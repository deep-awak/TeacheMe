import crypto from 'node:crypto';
import { detectAllowedMimeAndExt } from '../storage/fileStorage.js';
import { type StoredResource } from '../store/jsonStore.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors.js';
import type { LibraryResource } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class LibraryResourceService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, fileStorage, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async uploadResource(
      actorId: string,
      payload: {
        titre: string;
        matiere: string;
        courseId: string | null;
        folderId: string | null;
        originalName: string;
        mimeType: string;
        buffer: Buffer;
      },
    ): Promise<LibraryResource> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);
      if (payload.folderId && !dbRead.libraryFolders.some(
        (folder) => folder.id === payload.folderId && folder.ownerId === actorId,
      )) {
        throw new NotFoundError('Dossier introuvable dans votre bibliothèque.');
      }

      const detected = detectAllowedMimeAndExt(payload.buffer, payload.mimeType, payload.originalName);
      if (!detected.valid) {
        throw new ValidationError('Format non autorisé. Formats acceptés : PDF, Office (.docx, .pptx, .xlsx), Vidéo (.mp4, .webm) ou note texte (.txt, .md).');
      }

      const storageKey = await fileStorage.put(payload.buffer, detected.ext);

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        const res: StoredResource = {
          id: `res-${crypto.randomUUID().slice(0, 8)}`,
          titre: payload.titre,
          matiere: payload.matiere,
          type: detected.resourceType,
          fileName: payload.originalName,
          mimeType: detected.normalizedMime,
          sizeBytes: payload.buffer.byteLength,
          ownerId: actor.id,
          sharedWithIds: [],
          folderId: payload.folderId,
          courseId: payload.courseId,
          storageKey,
          createdAt: new Date().toISOString(),
        };
        db.resources.unshift(res);
        return {
          ...res,
          ownerNom: actor.nomComplet,
          sharedWithIdentifiants: [],
          folderId: res.folderId,
        };
      });
    },

    async moveResourceToFolder(actorId: string, resourceId: string, folderId: string | null): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const resource = db.resources.find((candidate) => candidate.id === resourceId);
        if (!resource) throw new NotFoundError('Ressource introuvable.');
        if (resource.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut déplacer cette ressource.');
        }
        if (folderId && !db.libraryFolders.some(
          (folder) => folder.id === folderId && folder.ownerId === actor.id,
        )) {
          throw new NotFoundError('Dossier introuvable dans votre bibliothèque.');
        }
        resource.folderId = folderId;
      });
    },

    async shareResource(actorId: string, resourceId: string, destinataireIdentifiant: string): Promise<LibraryResource> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const res = db.resources.find((r) => r.id === resourceId);
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut partager cette ressource.');
        }

        const recipient = db.users.find(
          (u) => u.identifiant.toLowerCase() === destinataireIdentifiant.trim().toLowerCase(),
        );
        if (!recipient) throw new NotFoundError('Aucun étudiant trouvé avec cet identifiant.');
        if (recipient.id === actor.id) throw new ValidationError('Vous êtes déjà propriétaire de cette ressource.');

        if (!res.sharedWithIds.includes(recipient.id)) {
          res.sharedWithIds.push(recipient.id);
        }

        return {
          ...res,
          ownerNom: actor.nomComplet,
          sharedWithIdentifiants: res.sharedWithIds
            .map((uid) => db.users.find((u) => u.id === uid)?.identifiant)
            .filter((v): v is string => Boolean(v)),
        };
      });
    },
    };
  }
}
