import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublicMediaFolder, PublicMediaStorage } from '@/types/storage.js';

export function resolveLocalPublicMediaFile(
  storageLocalDir: string,
  folder: string,
  fileName: string,
): string | null {
  const allowedFolders = new Set<PublicMediaFolder>(['images', 'videos', 'pdf']);
  if (!allowedFolders.has(folder as PublicMediaFolder)) return null;
  if (fileName.includes('\0')) return null;
  const sanitizedFileName = path.basename(fileName);
  if (!sanitizedFileName || sanitizedFileName !== fileName) return null;
  const rootDir = path.resolve(storageLocalDir, 'public-media', folder);
  const fullPath = path.resolve(rootDir, sanitizedFileName);
  if (!fullPath.startsWith(`${rootDir}${path.sep}`)) return null;
  return fullPath;
}

export function createLocalPublicMediaStorage(storageLocalDir: string): PublicMediaStorage {
  return {
    async put(buffer, folder, extension) {
      const cleanExtension = extension.startsWith('.') ? extension : `.${extension}`;
      const fileName = `${crypto.randomUUID()}${cleanExtension}`;
      const folderDir = path.resolve(storageLocalDir, 'public-media', folder);
      await fs.mkdir(folderDir, { recursive: true });
      await fs.writeFile(path.join(folderDir, fileName), buffer);
      return {
        path: `public-media/${folder}/${fileName}`,
        url: `/api/courses/public-media/${folder}/${encodeURIComponent(fileName)}`,
      };
    },
  };
}
