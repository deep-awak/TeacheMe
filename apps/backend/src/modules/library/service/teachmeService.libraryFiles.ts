import { ForbiddenError, NotFoundError } from '../../../lib/errors.js';
import type { TeachMeServiceRuntime } from '../../../types/services.js';
import type { DownloadedLibraryFile } from '../../../types/library.js';

export class LibraryFileService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, fileStorage, processScheduledSessions, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async downloadResource(actorId: string, resourceId: string): Promise<DownloadedLibraryFile> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const res = db.resources.find((r) => r.id === resourceId);
      if (!res) throw new NotFoundError('Ressource introuvable.');

      const allowed = res.ownerId === actor.id || res.sharedWithIds.includes(actor.id) || actor.role === 'SUPERADMIN';
      if (!allowed) {
        throw new ForbiddenError('Cette ressource appartient à une bibliothèque privée.');
      }

      const buffer = await fileStorage.getBuffer(res.storageKey);
      return { fileName: res.fileName, mimeType: res.mimeType, buffer };
    },

    async deleteResource(actorId: string, resourceId: string): Promise<void> {
      let keyToDelete: string | null = null;
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const idx = db.resources.findIndex((r) => r.id === resourceId);
        if (idx === -1) throw new NotFoundError('Ressource introuvable.');
        const res = db.resources[idx];
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Vous ne pouvez supprimer que vos propres fichiers.');
        }
        keyToDelete = res.storageKey;
        db.resources.splice(idx, 1);
      });
      if (keyToDelete) {
        await fileStorage.delete(keyToDelete);
      }
    },

    processScheduledSessions,
    };
  }
}
