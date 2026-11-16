import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type FileStorage = {
  put: (buffer: Buffer, extension: string) => Promise<string>;
  getBuffer: (storageKey: string) => Promise<Buffer>;
  delete: (storageKey: string) => Promise<void>;
  exists: (storageKey: string) => Promise<boolean>;
};

export function detectAllowedMimeAndExt(
  buffer: Buffer,
  declaredMime: string,
  originalName: string,
): { valid: boolean; ext: string; normalizedMime: string; resourceType: 'PDF' | 'OFFICE' | 'VIDEO' | 'NOTE' } {
  const hex4 = buffer.subarray(0, 4).toString('hex').toLowerCase();
  const extFromName = path.extname(originalName).toLowerCase();

  // PDF magic bytes: %PDF (25 50 44 46)
  if (hex4 === '25504446') {
    return { valid: true, ext: '.pdf', normalizedMime: 'application/pdf', resourceType: 'PDF' };
  }

  // Office OpenXML (docx, pptx, xlsx) are ZIP containers: PK\x03\x04 (50 4b 03 04)
  if (hex4 === '504b0304' && ['.docx', '.pptx', '.xlsx'].includes(extFromName)) {
    return { valid: true, ext: extFromName, normalizedMime: declaredMime || 'application/vnd.openxmlformats-officedocument', resourceType: 'OFFICE' };
  }

  // MP4 / WebM video signatures
  const ftyp = buffer.subarray(4, 8).toString('ascii');
  if (ftyp === 'ftyp' || hex4 === '1a45dfa3') {
    const ext = hex4 === '1a45dfa3' ? '.webm' : '.mp4';
    return { valid: true, ext, normalizedMime: ext === '.webm' ? 'video/webm' : 'video/mp4', resourceType: 'VIDEO' };
  }

  // Plain text / Markdown study notes
  if (['.txt', '.md'].includes(extFromName) || declaredMime.startsWith('text/')) {
    return { valid: true, ext: extFromName || '.txt', normalizedMime: 'text/plain; charset=utf-8', resourceType: 'NOTE' };
  }

  return { valid: false, ext: '', normalizedMime: '', resourceType: 'NOTE' };
}

export function createLocalFileStorage(baseDir: string): FileStorage {
  const safePath = (storageKey: string): string => {
    const sanitized = path.basename(storageKey);
    const full = path.resolve(baseDir, sanitized);
    if (!full.startsWith(path.resolve(baseDir))) {
      throw new Error('Clé de stockage non autorisée.');
    }
    return full;
  };

  return {
    async put(buffer: Buffer, extension: string): Promise<string> {
      await fs.mkdir(baseDir, { recursive: true });
      const cleanExt = extension.startsWith('.') ? extension : `.${extension}`;
      const storageKey = `${crypto.randomUUID()}${cleanExt}`;
      await fs.writeFile(safePath(storageKey), buffer);
      return storageKey;
    },

    async getBuffer(storageKey: string): Promise<Buffer> {
      return fs.readFile(safePath(storageKey));
    },

    async delete(storageKey: string): Promise<void> {
      try {
        await fs.unlink(safePath(storageKey));
      } catch {
        // Ignore if already removed
      }
    },

    async exists(storageKey: string): Promise<boolean> {
      try {
        await fs.access(safePath(storageKey));
        return true;
      } catch {
        return false;
      }
    },
  };
}
