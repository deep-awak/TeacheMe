import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createEmptyTeachMeDatabase,
  normalizeTeachMeDatabase,
} from '@/models/jsonStore.js';
import type { DataStore, TeachMeDatabase } from '@/types/database.js';

export function resolveLocalDatabasePath(databaseUrl: string): string {
  if (!databaseUrl.startsWith('file:')) {
    return path.resolve(process.cwd(), databaseUrl);
  }
  if (databaseUrl.startsWith('file://./') || databaseUrl.startsWith('file://../')) {
    return path.resolve(process.cwd(), databaseUrl.slice('file://'.length));
  }
  if (databaseUrl.startsWith('file:///') || databaseUrl.startsWith('file://localhost/')) {
    return fileURLToPath(databaseUrl);
  }
  return path.resolve(process.cwd(), databaseUrl.slice('file:'.length));
}

export async function createLocalFileDataStore(deps: {
  filePath: string;
}): Promise<DataStore> {
  const resolvedPath = path.resolve(deps.filePath);
  const directory = path.dirname(resolvedPath);

  const writeAtomic = async (db: TeachMeDatabase): Promise<void> => {
    await fs.mkdir(directory, { recursive: true });
    const tempPath = path.join(directory, `.${path.basename(resolvedPath)}.${crypto.randomUUID()}.tmp`);
    const payload = JSON.stringify(db, null, 2);
    await fs.writeFile(tempPath, payload, 'utf8');
    await fs.rename(tempPath, resolvedPath);
  };

  const readFromDisk = async (): Promise<TeachMeDatabase> => {
    const raw = await fs.readFile(resolvedPath, 'utf8');
    const parsed = JSON.parse(raw) as TeachMeDatabase;
    return normalizeTeachMeDatabase(parsed);
  };

  try {
    await fs.access(resolvedPath);
  } catch {
    await writeAtomic(createEmptyTeachMeDatabase());
  }

  let writeQueue: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<TeachMeDatabase> => {
    await writeQueue;
    return structuredClone(await readFromDisk());
  };

  const update = async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
    const task = writeQueue.then(async () => {
      const current = await readFromDisk();
      const next = structuredClone(current);
      const result = await mutator(next);
      const normalized = normalizeTeachMeDatabase(next);
      await writeAtomic(normalized);
      return result;
    });
    writeQueue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  };

  return {
    read,
    update,
    close: async () => {
      await writeQueue;
    },
  };
}
