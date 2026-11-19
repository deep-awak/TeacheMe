import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublicMediaFolder, PublicMediaStorage } from './githubMediaStorage.js';

export function createLocalPublicMediaStorage(baseDir: string): PublicMediaStorage {
  const rootDir = path.resolve(baseDir, 'public-media');

  return {
    async put(buffer: Buffer, folder: PublicMediaFolder, extension: string) {
      const cleanExtension = extension.startsWith('.') ? extension : `.${extension}`;
      const fileName = `${crypto.randomUUID()}${cleanExtension}`;
      const targetDir = path.join(rootDir, folder);
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, fileName), buffer);
      return {
        path: `${folder}/${fileName}`,
        url: `/api/courses/public-media/${folder}/${encodeURIComponent(fileName)}`,
      };
    },
  };
}
