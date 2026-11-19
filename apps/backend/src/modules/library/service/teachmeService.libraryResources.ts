import crypto from 'node:crypto';
import path from 'node:path';
import { detectAllowedMimeAndExt } from '@/lib/storage/fileStorage.js';
import type { StoredResource, TeachMeDatabase } from '@/types/database.js';
import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type {
  LibraryResource,
  ResourceVisibility,
  UpdateLibraryResourceInput,
  UpdateResourceVisibilityInput,
} from '@teachme/shared';
import type { LibraryResourceUploadInput } from '@/types/library.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';

function mapStoredResource(
  res: StoredResource,
  db: TeachMeDatabase,
  ownerNameOverride?: string,
): LibraryResource {
  const owner = db.users.find((u) => u.id === res.ownerId);
  return {
    id: res.id,
    titre: res.titre,
    matiere: res.matiere,
    type: res.type,
    fileName: res.fileName,
    mimeType: res.mimeType,
    sizeBytes: res.sizeBytes,
    ownerId: res.ownerId,
    ownerNom: ownerNameOverride ?? owner?.nomComplet ?? 'Étudiant',
    visibility: res.visibility,
    sharedWithIds: res.sharedWithIds,
    sharedWithIdentifiants: res.sharedWithIds
      .map((uid) => db.users.find((u) => u.id === uid)?.identifiant)
      .filter((v): v is string => Boolean(v)),
    folderId: res.folderId,
    driveFileId: res.driveFileId,
    courseId: res.courseId,
    createdAt: res.createdAt,
    updatedAt: res.updatedAt,
  };
}

function resolveRecipientIds(
  db: TeachMeDatabase,
  ownerId: string,
  idents: string[] = [],
  ids: string[] = [],
): string[] {
  const resolved = new Set<string>();
  for (const id of ids) {
    const recipient = db.users.find((u) => u.id === id && u.statut === 'VALIDE');
    if (!recipient) throw new NotFoundError('Un des utilisateurs sélectionnés est introuvable.');
    if (recipient.id === ownerId) {
      throw new ValidationError('Vous êtes déjà propriétaire de cette ressource.');
    }
    resolved.add(recipient.id);
  }
  for (const ident of idents) {
    const normalized = ident.trim().toLowerCase();
    if (!normalized) continue;
    const recipient = db.users.find(
      (u) => u.identifiant.toLowerCase() === normalized && u.statut === 'VALIDE',
    );
    if (!recipient) {
      throw new NotFoundError(`Aucun étudiant validé trouvé avec l’identifiant "${ident.trim()}".`);
    }
    if (recipient.id === ownerId) {
      throw new ValidationError('Vous êtes déjà propriétaire de cette ressource.');
    }
    resolved.add(recipient.id);
  }
  return Array.from(resolved);
}

export class LibraryResourceService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      driveStorage,
      findUserOrThrow,
      assertValidatedAccount,
      ensureUserDriveWorkspace,
    } = this.runtime;

    return {
    async uploadResource(
      actorId: string,
      payload: LibraryResourceUploadInput,
    ): Promise<LibraryResource> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const { rootFolderId } = await ensureUserDriveWorkspace(actorCheck.id);
      const dbWithDrive = await store.read();
      const actorFolders = dbWithDrive.libraryFolders.filter((folder) => folder.ownerId === actorId);

      const targetFolder = payload.folderId
        ? actorFolders.find((folder) => folder.id === payload.folderId)
        : (actorFolders.find((folder) => folder.defaultKey === 'livres') ??
           actorFolders.find((folder) => !folder.isRoot) ??
           actorFolders.find((folder) => folder.id === rootFolderId));

      if (!targetFolder) {
        throw new NotFoundError('Dossier introuvable dans votre espace Drive.');
      }

      const detected = detectAllowedMimeAndExt(
        payload.buffer,
        payload.mimeType,
        payload.originalName,
      );
      if (!detected.valid) {
        throw new ValidationError(
          'Format non autorisé. Formats acceptés : PDF, Office (.docx, .pptx, .xlsx), Vidéo (.mp4, .webm), Audio (.mp3, .wav, .ogg, .m4a) ou note texte (.txt, .md).',
        );
      }

      const visibility: ResourceVisibility = payload.visibility ?? 'PRIVATE';
      const resolvedSharedIds =
        visibility === 'SHARED_WITH_USERS'
          ? resolveRecipientIds(dbWithDrive, actorId, payload.sharedWithIdentifiants ?? [], [])
          : [];

      const parentDriveFolderId = targetFolder.driveFolderId ?? '';
      const uploaded = await driveStorage.uploadFileStream({
        buffer: payload.buffer,
        fileName: path.basename(payload.originalName) || `fichier${detected.ext}`,
        mimeType: detected.normalizedMime,
        parentDriveFolderId,
        extension: detected.ext,
      });

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        const now = new Date().toISOString();
        const res: StoredResource = {
          id: `res-${crypto.randomUUID().slice(0, 8)}`,
          titre: payload.titre,
          matiere: payload.matiere,
          type: detected.resourceType,
          fileName: path.basename(payload.originalName) || `fichier${detected.ext}`,
          mimeType: detected.normalizedMime,
          sizeBytes: uploaded.sizeBytes,
          ownerId: actor.id,
          visibility,
          sharedWithIds: resolvedSharedIds,
          folderId: targetFolder.id,
          driveFileId: uploaded.driveFileId,
          courseId: payload.courseId,
          storageKey: uploaded.storageKey,
          createdAt: now,
          updatedAt: now,
        };
        db.resources.unshift(res);
        return mapStoredResource(res, db, actor.nomComplet);
      });
    },

    async updateResource(
      actorId: string,
      resourceId: string,
      input: UpdateLibraryResourceInput,
    ): Promise<LibraryResource> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const { rootFolderId, rootDriveFolderId } = await ensureUserDriveWorkspace(actorCheck.id);
      const dbWithDrive = await store.read();
      const resource = dbWithDrive.resources.find((candidate) => candidate.id === resourceId);
      if (!resource) throw new NotFoundError('Ressource introuvable.');
      if (resource.ownerId !== actorId) {
        throw new ForbiddenError('Seul le propriétaire peut modifier cette ressource.');
      }

      const actorFolders = dbWithDrive.libraryFolders.filter((folder) => folder.ownerId === actorId);
      const targetFolderId =
        input.folderId === undefined
          ? resource.folderId
          : (input.folderId ?? rootFolderId);

      const targetFolder = targetFolderId
        ? actorFolders.find((folder) => folder.id === targetFolderId)
        : actorFolders.find((folder) => folder.id === rootFolderId);

      if (!targetFolder) {
        throw new NotFoundError('Dossier introuvable dans votre espace Drive.');
      }

      const nextFileName =
        input.fileName !== undefined
          ? path.basename(input.fileName.trim())
          : resource.fileName;

      if (!nextFileName) {
        throw new ValidationError('Nom de fichier invalide.');
      }

      if (resource.driveFileId) {
        if (nextFileName !== resource.fileName) {
          await driveStorage.renameItem(resource.driveFileId, nextFileName, rootDriveFolderId);
        }
        if (targetFolder.id !== resource.folderId && targetFolder.driveFolderId) {
          const previousFolder = actorFolders.find((folder) => folder.id === resource.folderId);
          await driveStorage.moveItem(
            resource.driveFileId,
            targetFolder.driveFolderId,
            previousFolder?.driveFolderId ?? null,
            rootDriveFolderId,
          );
        }
      }

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const current = db.resources.find((candidate) => candidate.id === resourceId);
        if (!current) throw new NotFoundError('Ressource introuvable.');
        if (current.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut modifier cette ressource.');
        }

        if (input.titre !== undefined) {
          current.titre = input.titre.trim();
        }
        if (input.fileName !== undefined) {
          current.fileName = nextFileName;
          if (input.titre === undefined) {
            const stem = nextFileName.replace(/\.[^.]+$/, '').trim();
            if (stem.length >= 2) current.titre = stem;
          }
        }
        if (input.folderId !== undefined) {
          current.folderId = targetFolder.id;
        }
        current.updatedAt = new Date().toISOString();
        return mapStoredResource(current, db, actor.nomComplet);
      });
    },

    async moveResourceToFolder(
      actorId: string,
      resourceId: string,
      folderId: string | null,
    ): Promise<void> {
      await this.updateResource(actorId, resourceId, { folderId });
    },

    async updateResourceVisibility(
      actorId: string,
      resourceId: string,
      input: UpdateResourceVisibilityInput,
    ): Promise<LibraryResource> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const res = db.resources.find((candidate) => candidate.id === resourceId);
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut modifier la visibilité de cette ressource.');
        }

        if (input.visibility === 'PRIVATE') {
          res.visibility = 'PRIVATE';
          res.sharedWithIds = [];
        } else if (input.visibility === 'PUBLIC_PLATFORM') {
          res.visibility = 'PUBLIC_PLATFORM';
        } else {
          res.visibility = 'SHARED_WITH_USERS';
          if (input.sharedWithIds !== undefined || input.sharedWithIdentifiants !== undefined) {
            res.sharedWithIds = resolveRecipientIds(
              db,
              actor.id,
              input.sharedWithIdentifiants ?? [],
              input.sharedWithIds ?? [],
            );
          }
        }

        res.updatedAt = new Date().toISOString();
        return mapStoredResource(res, db, actor.nomComplet);
      });
    },

    async shareResource(
      actorId: string,
      resourceId: string,
      destinataireIdentifiant: string | string[],
    ): Promise<LibraryResource> {
      const identList = Array.isArray(destinataireIdentifiant)
        ? destinataireIdentifiant
        : [destinataireIdentifiant];
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const res = db.resources.find((r) => r.id === resourceId);
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut partager cette ressource.');
        }

        const addedIds = resolveRecipientIds(db, actor.id, identList, []);
        for (const recipientId of addedIds) {
          if (!res.sharedWithIds.includes(recipientId)) {
            res.sharedWithIds.push(recipientId);
          }
        }

        if (res.visibility === 'PRIVATE') {
          res.visibility = 'SHARED_WITH_USERS';
        }
        res.updatedAt = new Date().toISOString();

        return mapStoredResource(res, db, actor.nomComplet);
      });
    },

    async unshareResource(
      actorId: string,
      resourceId: string,
      recipientUserId: string,
    ): Promise<LibraryResource> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const res = db.resources.find((r) => r.id === resourceId);
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut retirer un partage.');
        }

        res.sharedWithIds = res.sharedWithIds.filter((uid) => uid !== recipientUserId);
        if (res.sharedWithIds.length === 0 && res.visibility === 'SHARED_WITH_USERS') {
          res.visibility = 'PRIVATE';
        }
        res.updatedAt = new Date().toISOString();

        return mapStoredResource(res, db, actor.nomComplet);
      });
    },
    };
  }
}
