import crypto from 'node:crypto';
import type { StoredResource } from '@/types/database.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type {
  CreateLibraryFolderInput,
  LibraryFolder,
  LibraryListQuery,
  LibraryRecipientOption,
  LibraryResource,
  LibraryResourcesResult,
  UpdateLibraryFolderInput,
} from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';

function collectDescendantFolderIds(
  folders: LibraryFolder[],
  rootFolderId: string,
): Set<string> {
  const result = new Set<string>([rootFolderId]);
  let added = true;
  while (added) {
    added = false;
    for (const folder of folders) {
      if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
        result.add(folder.id);
        added = true;
      }
    }
  }
  return result;
}

export class LibraryCatalogService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      fileStorage,
      driveStorage,
      findUserOrThrow,
      assertValidatedAccount,
      ensureUserDriveWorkspace,
    } = this.runtime;

    return {
    async listResources(actorId: string, query: LibraryListQuery = {}): Promise<LibraryResourcesResult> {
      const precheck = await store.read();
      const preActor = findUserOrThrow(precheck, actorId);
      assertValidatedAccount(preActor);

      const { rootFolderId } = await ensureUserDriveWorkspace(preActor.id);

      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      const usersById = new Map(db.users.map((user) => [user.id, user]));

      const mapResource = (r: StoredResource): LibraryResource => {
        const owner = usersById.get(r.ownerId);
        const sharedIdents = r.sharedWithIds
          .map((uid) => usersById.get(uid)?.identifiant)
          .filter((v): v is string => Boolean(v));
        return {
          id: r.id,
          titre: r.titre,
          matiere: r.matiere,
          type: r.type,
          fileName: r.fileName,
          mimeType: r.mimeType,
          sizeBytes: r.sizeBytes,
          ownerId: r.ownerId,
          ownerNom: owner?.nomComplet ?? 'Étudiant',
          visibility: r.visibility ?? (r.sharedWithIds.length > 0 ? 'SHARED_WITH_USERS' : 'PRIVATE'),
          sharedWithIds: r.sharedWithIds,
          sharedWithIdentifiants: sharedIdents,
          folderId: r.folderId ?? null,
          driveFileId: r.driveFileId ?? null,
          courseId: r.courseId,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        };
      };

      const ownedResources = db.resources.filter((resource) => resource.ownerId === actor.id);
      const sharedResources = db.resources.filter(
        (resource) =>
          resource.ownerId !== actor.id &&
          resource.visibility !== 'PUBLIC_PLATFORM' &&
          resource.sharedWithIds.includes(actor.id),
      );
      const publicResources = db.resources.filter(
        (resource) => resource.visibility === 'PUBLIC_PLATFORM',
      );

      const folderCounts = ownedResources.reduce<Record<string, number>>((counts, resource) => {
        if (resource.folderId) counts[resource.folderId] = (counts[resource.folderId] ?? 0) + 1;
        return counts;
      }, {});

      let selectedResources: StoredResource[];
      if (query.scope === 'shared') {
        selectedResources = sharedResources;
      } else if (query.scope === 'public') {
        selectedResources = publicResources;
      } else {
        selectedResources = ownedResources.filter(
          (resource) => !query.folderId || resource.folderId === query.folderId,
        );
      }

      const searchTerm = query.search?.trim().toLocaleLowerCase('fr');
      if (searchTerm) {
        selectedResources = selectedResources.filter((resource) => {
          const ownerName = usersById.get(resource.ownerId)?.nomComplet ?? '';
          return (
            resource.titre.toLocaleLowerCase('fr').includes(searchTerm) ||
            resource.fileName.toLocaleLowerCase('fr').includes(searchTerm) ||
            resource.matiere.toLocaleLowerCase('fr').includes(searchTerm) ||
            ownerName.toLocaleLowerCase('fr').includes(searchTerm)
          );
        });
      }

      const page = paginateByCreatedAt(selectedResources, query);

      return {
        rootFolderId,
        folders: db.libraryFolders.filter((folder) => folder.ownerId === actor.id),
        folderCounts,
        counts: {
          owned: ownedResources.length,
          sharedWithMe: sharedResources.length,
          publicPlatform: publicResources.length,
        },
        resources: { ...page, items: page.items.map(mapResource) },
      };
    },

    async listLibraryRecipients(actorId: string, search?: string): Promise<LibraryRecipientOption[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const classById = new Map(db.classes.map((cls) => [cls.id, cls.nom]));
      const query = search?.trim().toLocaleLowerCase('fr') ?? '';

      return db.users
        .filter((candidate) => {
          if (candidate.id === actor.id) return false;
          if (candidate.statut !== 'VALIDE') return false;
          if (!query) return true;
          return (
            candidate.identifiant.toLocaleLowerCase('fr').includes(query) ||
            candidate.nomComplet.toLocaleLowerCase('fr').includes(query)
          );
        })
        .slice(0, 30)
        .map((candidate) => {
          let avatarHash = 0;
          for (const char of candidate.id) avatarHash = (avatarHash * 31 + char.charCodeAt(0)) | 0;
          return {
            id: candidate.id,
            identifiant: candidate.identifiant,
            nomComplet: candidate.nomComplet,
            classeNom: candidate.classeId ? (classById.get(candidate.classeId) ?? null) : null,
            avatarId: candidate.avatarId ?? (Math.abs(avatarHash) % 24),
          };
        });
    },

    async createLibraryFolder(actorId: string, input: CreateLibraryFolderInput): Promise<LibraryFolder> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const { rootFolderId } = await ensureUserDriveWorkspace(actorCheck.id);
      const dbWithDrive = await store.read();
      const actorFolders = dbWithDrive.libraryFolders.filter((folder) => folder.ownerId === actorId);
      const targetParentId = input.parentId ?? rootFolderId;
      const parentFolder = actorFolders.find((folder) => folder.id === targetParentId);
      if (!parentFolder) {
        throw new NotFoundError('Dossier parent introuvable dans votre espace Drive.');
      }

      const trimmedName = input.nom.trim();
      const normalizedName = trimmedName.toLocaleLowerCase('fr');
      if (actorFolders.some(
        (folder) =>
          folder.parentId === targetParentId &&
          folder.nom.trim().toLocaleLowerCase('fr') === normalizedName,
      )) {
        throw new ConflictError('Un dossier porte déjà ce nom à cet emplacement.');
      }

      const parentDriveId = parentFolder.driveFolderId;
      const driveFolderId = parentDriveId
        ? await driveStorage.createFolder(trimmedName, parentDriveId)
        : null;

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const folders = db.libraryFolders.filter((folder) => folder.ownerId === actor.id);
        if (!folders.some((folder) => folder.id === targetParentId)) {
          throw new NotFoundError('Dossier parent introuvable dans votre espace Drive.');
        }
        if (folders.some(
          (folder) =>
            folder.parentId === targetParentId &&
            folder.nom.trim().toLocaleLowerCase('fr') === normalizedName,
        )) {
          throw new ConflictError('Un dossier porte déjà ce nom à cet emplacement.');
        }

        const now = new Date().toISOString();
        const folder: LibraryFolder = {
          id: `folder-${crypto.randomUUID()}`,
          ownerId: actor.id,
          parentId: targetParentId,
          driveFolderId,
          nom: trimmedName,
          isRoot: false,
          isDefault: false,
          defaultKey: null,
          createdAt: now,
          updatedAt: now,
        };
        db.libraryFolders.push(folder);
        return folder;
      });
    },

    async updateLibraryFolder(
      actorId: string,
      folderId: string,
      input: UpdateLibraryFolderInput,
    ): Promise<LibraryFolder> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const { rootFolderId, rootDriveFolderId } = await ensureUserDriveWorkspace(actorCheck.id);
      const dbWithDrive = await store.read();
      const actorFolders = dbWithDrive.libraryFolders.filter((folder) => folder.ownerId === actorId);
      const existing = dbWithDrive.libraryFolders.find((folder) => folder.id === folderId);
      if (!existing) throw new NotFoundError('Dossier introuvable.');
      if (existing.ownerId !== actorId) {
        throw new ForbiddenError('Vous ne pouvez modifier que vos propres dossiers.');
      }
      if (existing.isRoot || existing.id === rootFolderId) {
        throw new ForbiddenError(
          'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
        );
      }

      const nextName = input.nom !== undefined ? input.nom.trim() : existing.nom;
      const nextParentId =
        input.parentId === undefined
          ? existing.parentId
          : (input.parentId ?? rootFolderId);

      const targetParent = actorFolders.find((folder) => folder.id === nextParentId);
      if (!targetParent) {
        throw new NotFoundError('Dossier de destination introuvable dans votre espace Drive.');
      }

      const subtreeIds = collectDescendantFolderIds(actorFolders, existing.id);
      if (subtreeIds.has(targetParent.id)) {
        throw new ValidationError('Impossible de déplacer un dossier dans lui-même ou un de ses sous-dossiers.');
      }

      const normalizedNextName = nextName.toLocaleLowerCase('fr');
      if (actorFolders.some(
        (folder) =>
          folder.id !== existing.id &&
          folder.parentId === targetParent.id &&
          folder.nom.trim().toLocaleLowerCase('fr') === normalizedNextName,
      )) {
        throw new ConflictError('Un dossier porte déjà ce nom à cet emplacement.');
      }

      if (existing.driveFolderId) {
        if (nextName !== existing.nom) {
          await driveStorage.renameItem(existing.driveFolderId, nextName, rootDriveFolderId);
        }
        if (targetParent.id !== existing.parentId && targetParent.driveFolderId) {
          const previousParent = actorFolders.find((folder) => folder.id === existing.parentId);
          await driveStorage.moveItem(
            existing.driveFolderId,
            targetParent.driveFolderId,
            previousParent?.driveFolderId ?? null,
            rootDriveFolderId,
          );
        }
      }

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const folder = db.libraryFolders.find((candidate) => candidate.id === folderId);
        if (!folder) throw new NotFoundError('Dossier introuvable.');
        if (folder.ownerId !== actor.id) {
          throw new ForbiddenError('Vous ne pouvez modifier que vos propres dossiers.');
        }
        if (folder.isRoot) {
          throw new ForbiddenError(
            'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
          );
        }
        folder.nom = nextName;
        folder.parentId = targetParent.id;
        folder.updatedAt = new Date().toISOString();
        return folder;
      });
    },

    async deleteLibraryFolder(actorId: string, folderId: string): Promise<void> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const { rootFolderId, rootDriveFolderId } = await ensureUserDriveWorkspace(actorCheck.id);
      const dbWithDrive = await store.read();
      const actorFolders = dbWithDrive.libraryFolders.filter((folder) => folder.ownerId === actorId);
      const target = dbWithDrive.libraryFolders.find((folder) => folder.id === folderId);
      if (!target) throw new NotFoundError('Dossier introuvable.');
      if (target.ownerId !== actorId) {
        throw new ForbiddenError('Vous ne pouvez supprimer que vos propres dossiers.');
      }
      if (target.isRoot || target.id === rootFolderId) {
        throw new ForbiddenError(
          'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
        );
      }

      if (target.driveFolderId) {
        await driveStorage.deleteItem(target.driveFolderId, rootDriveFolderId);
      }

      const subtreeIds = collectDescendantFolderIds(actorFolders, target.id);
      const storageKeysToDelete: string[] = [];

      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const currentFolder = db.libraryFolders.find((candidate) => candidate.id === folderId);
        if (!currentFolder) throw new NotFoundError('Dossier introuvable.');
        if (currentFolder.ownerId !== actor.id) {
          throw new ForbiddenError('Vous ne pouvez supprimer que vos propres dossiers.');
        }
        if (currentFolder.isRoot) {
          throw new ForbiddenError(
            'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
          );
        }

        const currentSubtreeIds = collectDescendantFolderIds(
          db.libraryFolders.filter((folder) => folder.ownerId === actor.id),
          currentFolder.id,
        );

        for (let i = db.resources.length - 1; i >= 0; i -= 1) {
          const res = db.resources[i]!;
          if (res.ownerId === actor.id && res.folderId && currentSubtreeIds.has(res.folderId)) {
            if (!driveStorage.isGoogleDrive && res.storageKey) {
              storageKeysToDelete.push(res.storageKey);
            }
            db.resources.splice(i, 1);
          }
        }

        for (let i = db.libraryFolders.length - 1; i >= 0; i -= 1) {
          const folder = db.libraryFolders[i]!;
          if (folder.ownerId === actor.id && currentSubtreeIds.has(folder.id)) {
            db.libraryFolders.splice(i, 1);
          }
        }
      });

      for (const key of storageKeysToDelete) {
        await fileStorage.delete(key);
      }
      void subtreeIds;
    },
    };
  }
}
