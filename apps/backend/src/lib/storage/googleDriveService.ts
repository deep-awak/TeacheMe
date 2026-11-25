import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { google, type drive_v3 } from 'googleapis';
import { ForbiddenError, NotFoundError } from '@/lib/errors.js';
import type { DefaultDriveFolderKey } from '@teachme/shared';
import type {
  DriveDownloadedStream,
  DriveFileUploadResult,
  DriveProvisionedWorkspace,
  DriveWorkspaceStorage,
  FileStorage,
  GoogleDriveConfig,
} from '@/types/storage.js';

const DRIVE_FOLDER_MIME = 'application/vnd.google-apps.folder';
const DEFAULT_SUBFOLDER_KEYS: readonly DefaultDriveFolderKey[] = ['lessons', 'exercices', 'livres', 'audio'];

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function assertNotRoot(driveItemId: string, userRootDriveFolderId: string): void {
  if (driveItemId === userRootDriveFolderId) {
    throw new ForbiddenError(
      'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
    );
  }
}

export function createGoogleDriveWorkspaceStorage(config: GoogleDriveConfig): DriveWorkspaceStorage {
  const auth = new google.auth.JWT({
    email: config.clientEmail,
    key: config.privateKey,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });
  const drive = google.drive({ version: 'v3', auth });

  const findFolderByName = async (name: string, parentId: string): Promise<string | null> => {
    const query = [
      `name = '${escapeDriveQueryValue(name)}'`,
      `'${escapeDriveQueryValue(parentId)}' in parents`,
      `mimeType = '${DRIVE_FOLDER_MIME}'`,
      'trashed = false',
    ].join(' and ');

    const response = await drive.files.list({
      q: query,
      fields: 'files(id, name)',
      pageSize: 1,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    return response.data.files?.[0]?.id ?? null;
  };

  const createDriveFolder = async (name: string, parentId: string): Promise<string> => {
    const response = await drive.files.create({
      requestBody: {
        name,
        mimeType: DRIVE_FOLDER_MIME,
        parents: [parentId],
      },
      fields: 'id',
      supportsAllDrives: true,
    });
    const createdId = response.data.id;
    if (!createdId) {
      throw new Error(`Impossible de créer le dossier Google Drive "${name}".`);
    }
    return createdId;
  };

  const findOrCreateFolder = async (name: string, parentId: string): Promise<string> => {
    const existing = await findFolderByName(name, parentId);
    if (existing) return existing;
    return createDriveFolder(name, parentId);
  };

  const verifyDriveItemExists = async (fileId: string): Promise<drive_v3.Schema$File> => {
    const response = await drive.files.get({
      fileId,
      fields: 'id, parents, trashed',
      supportsAllDrives: true,
    });
    if (!response.data.id || response.data.trashed) {
      throw new NotFoundError('Élément introuvable sur Google Drive.');
    }
    return response.data;
  };

  const assertInsideUserTree = async (
    driveItemId: string,
    userRootDriveFolderId: string,
    allowRoot = false,
  ): Promise<void> => {
    if (driveItemId === userRootDriveFolderId) {
      if (allowRoot) return;
      throw new ForbiddenError(
        'Le dossier racine de votre espace Drive ne peut ni être renommé, ni déplacé, ni supprimé.',
      );
    }

    let currentId: string | undefined = driveItemId;
    const visited = new Set<string>();
    for (let depth = 0; depth < 24 && currentId; depth += 1) {
      if (visited.has(currentId)) break;
      visited.add(currentId);
      const item = await verifyDriveItemExists(currentId);
      const parents = item.parents ?? [];
      if (parents.includes(userRootDriveFolderId)) {
        return;
      }
      currentId = parents[0];
    }

    throw new ForbiddenError('Accès refusé : cet élément sort de votre espace Drive isolé.');
  };

  return {
    isGoogleDrive: true,

    async ensureUserWorkspace(
      userId,
      existingRootDriveId,
      existingSubfolderDriveIds = {},
    ): Promise<DriveProvisionedWorkspace> {
      const rootFolderId = existingRootDriveId
        ? existingRootDriveId
        : await findOrCreateFolder(`user_${userId}`, config.rootParentId);

      const subfolders = {} as Record<DefaultDriveFolderKey, string>;
      for (const key of DEFAULT_SUBFOLDER_KEYS) {
        const existingId = existingSubfolderDriveIds[key];
        subfolders[key] = existingId ?? (await findOrCreateFolder(key, rootFolderId));
      }

      return { rootFolderId, subfolders };
    },

    async createFolder(name, parentDriveFolderId): Promise<string> {
      return createDriveFolder(name, parentDriveFolderId);
    },

    async findOrCreateFolder(name, parentDriveFolderId): Promise<string> {
      return findOrCreateFolder(name, parentDriveFolderId);
    },

    async renameItem(driveItemId, newName, userRootDriveFolderId): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
      await assertInsideUserTree(driveItemId, userRootDriveFolderId, false);
      await drive.files.update({
        fileId: driveItemId,
        requestBody: { name: newName },
        fields: 'id, name',
        supportsAllDrives: true,
      });
    },

    async moveItem(
      driveItemId,
      targetParentDriveFolderId,
      previousParentDriveFolderId,
      userRootDriveFolderId,
    ): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
      await assertInsideUserTree(driveItemId, userRootDriveFolderId, false);
      await assertInsideUserTree(targetParentDriveFolderId, userRootDriveFolderId, true);

      const item = await verifyDriveItemExists(driveItemId);
      const removeParents = previousParentDriveFolderId
        ?? (item.parents && item.parents.length > 0 ? item.parents.join(',') : undefined);

      await drive.files.update({
        fileId: driveItemId,
        addParents: targetParentDriveFolderId,
        ...(removeParents ? { removeParents } : {}),
        fields: 'id, parents',
        supportsAllDrives: true,
      });
    },

    async deleteItem(driveItemId, userRootDriveFolderId): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
      await assertInsideUserTree(driveItemId, userRootDriveFolderId, false);
      await drive.files.delete({
        fileId: driveItemId,
        supportsAllDrives: true,
      });
    },

    async uploadFileStream({
      buffer,
      fileName,
      mimeType,
      parentDriveFolderId,
    }): Promise<DriveFileUploadResult> {
      const response = await drive.files.create({
        requestBody: {
          name: fileName,
          parents: [parentDriveFolderId],
        },
        media: {
          mimeType,
          body: Readable.from(buffer),
        },
        fields: 'id, size',
        supportsAllDrives: true,
      });

      const driveFileId = response.data.id;
      if (!driveFileId) {
        throw new Error('Échec de l’envoi du fichier vers Google Drive.');
      }

      return {
        driveFileId,
        storageKey: driveFileId,
        sizeBytes: Number(response.data.size ?? buffer.byteLength),
      };
    },

    async getFileStream({ driveFileId, storageKey }): Promise<DriveDownloadedStream> {
      const targetId = driveFileId ?? storageKey;
      if (!targetId) {
        throw new NotFoundError('Identifiant Google Drive manquant.');
      }
      const response = await drive.files.get(
        {
          fileId: targetId,
          alt: 'media',
          supportsAllDrives: true,
        },
        { responseType: 'stream' },
      );

      return {
        stream: response.data as NodeJS.ReadableStream,
      };
    },
  };
}

export function createLocalDriveWorkspaceStorage(fileStorage: FileStorage): DriveWorkspaceStorage {
  return {
    isGoogleDrive: false,

    async ensureUserWorkspace(
      userId,
      existingRootDriveId,
      existingSubfolderDriveIds = {},
    ): Promise<DriveProvisionedWorkspace> {
      const rootFolderId = existingRootDriveId ?? `local-drive-root-${userId}`;
      const subfolders = {
        lessons: existingSubfolderDriveIds.lessons ?? `local-drive-folder-${userId}-lessons`,
        exercices: existingSubfolderDriveIds.exercices ?? `local-drive-folder-${userId}-exercices`,
        livres: existingSubfolderDriveIds.livres ?? `local-drive-folder-${userId}-livres`,
        audio: existingSubfolderDriveIds.audio ?? `local-drive-folder-${userId}-audio`,
      };
      return { rootFolderId, subfolders };
    },

    async createFolder(): Promise<string> {
      return `local-drive-folder-${crypto.randomUUID()}`;
    },

    async findOrCreateFolder(name, parentDriveFolderId): Promise<string> {
      return `local-drive-folder-${parentDriveFolderId}-${name}`;
    },

    async renameItem(driveItemId, _newName, userRootDriveFolderId): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
    },

    async moveItem(
      driveItemId,
      _targetParentDriveFolderId,
      _previousParentDriveFolderId,
      userRootDriveFolderId,
    ): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
    },

    async deleteItem(driveItemId, userRootDriveFolderId): Promise<void> {
      assertNotRoot(driveItemId, userRootDriveFolderId);
    },

    async uploadFileStream({ buffer, extension }): Promise<DriveFileUploadResult> {
      const storageKey = await fileStorage.put(buffer, extension);
      return {
        driveFileId: `local-drive-file-${crypto.randomUUID()}`,
        storageKey,
        sizeBytes: buffer.byteLength,
      };
    },

    async getFileStream({ storageKey }): Promise<DriveDownloadedStream> {
      if (!storageKey) {
        throw new NotFoundError('Fichier introuvable dans le stockage local.');
      }
      const buffer = await fileStorage.getBuffer(storageKey);
      return {
        stream: Readable.from(buffer),
        sizeBytes: buffer.byteLength,
      };
    },
  };
}
