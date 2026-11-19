import crypto from 'node:crypto';
import type { StoredResource } from '@/types/database.js';
import { ConflictError } from '@/lib/errors.js';
import type { CreateLibraryFolderInput, LibraryListQuery, LibraryResource, LibraryFolder, LibraryResourcesResult } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';

export class LibraryCatalogService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async listResources(actorId: string, query: LibraryListQuery = {}): Promise<LibraryResourcesResult> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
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
          sharedWithIds: r.sharedWithIds,
          sharedWithIdentifiants: sharedIdents,
          folderId: r.folderId ?? null,
          courseId: r.courseId,
          createdAt: r.createdAt,
        };
      };

      const ownedResources = db.resources.filter((resource) => resource.ownerId === actor.id);
      const sharedResources = db.resources.filter(
        (resource) => resource.ownerId !== actor.id && resource.sharedWithIds.includes(actor.id),
      );
      const folderCounts = ownedResources.reduce<Record<string, number>>((counts, resource) => {
        if (resource.folderId) counts[resource.folderId] = (counts[resource.folderId] ?? 0) + 1;
        return counts;
      }, {});
      const selectedResources = query.scope === 'shared'
        ? sharedResources
        : ownedResources.filter((resource) => !query.folderId || resource.folderId === query.folderId);
      const page = paginateByCreatedAt(selectedResources, query);

      return {
        folders: db.libraryFolders.filter((folder) => folder.ownerId === actor.id),
        folderCounts,
        counts: { owned: ownedResources.length, sharedWithMe: sharedResources.length },
        resources: { ...page, items: page.items.map(mapResource) },
      };
    },

    async createLibraryFolder(actorId: string, input: CreateLibraryFolderInput): Promise<LibraryFolder> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const normalizedName = input.nom.trim().toLocaleLowerCase('fr');
        if (db.libraryFolders.some(
          (folder) =>
            folder.ownerId === actor.id &&
            folder.nom.trim().toLocaleLowerCase('fr') === normalizedName,
        )) {
          throw new ConflictError('Un dossier porte déjà ce nom dans votre bibliothèque.');
        }

        const folder: LibraryFolder = {
          id: `folder-${crypto.randomUUID()}`,
          ownerId: actor.id,
          nom: input.nom.trim(),
          isDefault: false,
          createdAt: new Date().toISOString(),
        };
        db.libraryFolders.push(folder);
        return folder;
      });
    },
    };
  }
}
