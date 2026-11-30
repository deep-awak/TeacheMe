import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadConfig } from '@/lib/config.js';
import {
  createLocalFileDataStore,
  resolveLocalDatabasePath,
} from '@/models/localFileStore.js';

test('loadConfig defaults to local file database in development and blocks file: in production', () => {
  const devConfig = loadConfig({ NODE_ENV: 'development' });
  assert.equal(devConfig.isLocalFileDb, true);
  assert.equal(devConfig.databaseUrl, 'file://./data/teachme-local.json');
  assert.equal(devConfig.demoMode, true);

  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'file://./data/teachme-local.json',
        APP_URL: 'https://teachme.example.com',
        SESSION_SECRET: 's'.repeat(32),
        BULLETIN_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
        SMTP_USER: 'teachme.test@gmail.com',
        SMTP_PASS: 'app-password-16ch',
      }),
    /ne peut pas être utilisée en production/,
  );
});

test('localFileStore persists normalized state across restarts and handles concurrent updates', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'teachme-local-store-'));
  const dbPath = path.join(tempDir, 'nested', 'db.json');

  try {
    assert.equal(resolveLocalDatabasePath(`file://${dbPath}`), dbPath);

    const store = await createLocalFileDataStore({ filePath: dbPath });
    const initial = await store.read();
    assert.ok(initial.classes.length >= 12);

    await Promise.all([
      store.update((db) => {
        db.classes.push({
          id: 'cls-custom-1',
          nom: 'Test 1',
          niveau: 'Test',
          createdAt: new Date().toISOString(),
        });
      }),
      store.update((db) => {
        db.classes.push({
          id: 'cls-custom-2',
          nom: 'Test 2',
          niveau: 'Test',
          createdAt: new Date().toISOString(),
        });
      }),
    ]);
    await store.close();

    const reopened = await createLocalFileDataStore({ filePath: dbPath });
    const persisted = await reopened.read();
    assert.ok(persisted.classes.some((c) => c.id === 'cls-custom-1'));
    assert.ok(persisted.classes.some((c) => c.id === 'cls-custom-2'));
    await reopened.close();
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
