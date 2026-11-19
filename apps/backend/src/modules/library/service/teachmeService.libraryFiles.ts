import { ForbiddenError, NotFoundError } from '@/lib/errors.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import type { DownloadedLibraryFile, StreamedLibraryFile } from '@/types/library.js';
import type { StoredResource, StoredUser } from '@/types/database.js';

function canReadLibraryResource(actor: StoredUser, res: StoredResource): boolean {
  if (actor.role === 'SUPERADMIN') return true;
  if (res.ownerId === actor.id) return true;
  if (res.visibility === 'PUBLIC_PLATFORM') return true;
  if (res.visibility === 'SHARED_WITH_USERS' && res.sharedWithIds.includes(actor.id)) return true;
  if (res.sharedWithIds.includes(actor.id)) return true;
  return false;
}

async function readableToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export class LibraryFileService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      fileStorage,
      driveStorage,
      processScheduledSessions,
      findUserOrThrow,
      assertValidatedAccount,
    } = this.runtime;

    return {
    async downloadResourceStream(
      actorId: string,
      resourceId: string,
    ): Promise<StreamedLibraryFile> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const res = db.resources.find((r) => r.id === resourceId);
      if (!res) throw new NotFoundError('Ressource introuvable.');

      if (!canReadLibraryResource(actor, res)) {
        throw new ForbiddenError('Vous n’avez pas la permission d’accéder à ce fichier.');
      }

      const downloaded = await driveStorage.getFileStream({
        driveFileId: res.driveFileId,
        storageKey: res.storageKey,
      });

      return {
        fileName: res.fileName,
        mimeType: res.mimeType,
        sizeBytes: downloaded.sizeBytes ?? res.sizeBytes,
        stream: downloaded.stream,
      };
    },

    async downloadResource(actorId: string, resourceId: string): Promise<DownloadedLibraryFile> {
      const streamed = await this.downloadResourceStream(actorId, resourceId);
      const buffer = await readableToBuffer(streamed.stream);
      return { fileName: streamed.fileName, mimeType: streamed.mimeType, buffer };
    },

    async deleteResource(actorId: string, resourceId: string): Promise<void> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

      const target = dbRead.resources.find((r) => r.id === resourceId);
      if (!target) throw new NotFoundError('Ressource introuvable.');
      if (target.ownerId !== actorCheck.id && actorCheck.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Vous ne pouvez supprimer que vos propres fichiers.');
      }

      const owner = dbRead.users.find((u) => u.id === target.ownerId);
      const rootDriveId = owner?.driveRootFolderId;
      if (target.driveFileId && rootDriveId) {
        await driveStorage.deleteItem(target.driveFileId, rootDriveId);
      }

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
        keyToDelete = !driveStorage.isGoogleDrive ? res.storageKey : null;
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
