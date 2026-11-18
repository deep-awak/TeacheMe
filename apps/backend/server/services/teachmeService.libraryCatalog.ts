import crypto from 'node:crypto';
import { type StoredResource } from '../store/jsonStore.js';
import { ConflictError } from '../errors.js';
import type { CreateLibraryFolderInput, LibraryResource, LibraryFolder } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class LibraryCatalogService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async listResources(actorId: string): Promise<{
      folders: LibraryFolder[];
      owned: LibraryResource[];
      sharedWithMe: LibraryResource[];
    }> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const mapResource = (r: StoredResource): LibraryResource => {
        const owner = db.users.find((u) => u.id === r.ownerId);
        const sharedIdents = r.sharedWithIds
          .map((uid) => db.users.find((u) => u.id === uid)?.identifiant)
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

      return {
        folders: db.libraryFolders.filter((folder) => folder.ownerId === actor.id),
        owned: db.resources.filter((r) => r.ownerId === actor.id).map(mapResource),
        sharedWithMe: db.resources
          .filter((r) => r.ownerId !== actor.id && r.sharedWithIds.includes(actor.id))
          .map(mapResource),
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
