import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadConfig } from '../../../../apps/backend/server/config.js';
import { createAesGcmEncryption, createPasswordHasher } from '../../../../apps/backend/server/security/crypto.js';
import { createTeachMeService } from '../../../../apps/backend/server/services/teachmeService.js';
import { createLocalFileStorage } from '../../../../apps/backend/server/storage/fileStorage.js';
import { runDemoDatabaseSeed } from '../../../../apps/backend/server/store/localDemoSeed.js';
import {
  createLocalFileDataStore,
  resolveLocalDatabasePath,
} from '../../../../apps/backend/server/store/localFileStore.js';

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
        RESEND_API_KEY: 're_test',
        RESEND_FROM_EMAIL: 'TeachMe <noreply@example.com>',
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

test('runDemoDatabaseSeed populates mock accounts, courses, library notes, sessions, and bulletins locally', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'teachme-local-seed-'));
  const dbPath = path.join(tempDir, 'teachme-local.json');
  const uploadsDir = path.join(tempDir, 'uploads');

  try {
    const config = loadConfig({ NODE_ENV: 'development', DATABASE_URL: `file://${dbPath}` });
    const store = await createLocalFileDataStore({ filePath: dbPath });
    const hasher = createPasswordHasher();
    const encryption = createAesGcmEncryption(config.bulletinKeyBase64);
    const fileStorage = createLocalFileStorage(uploadsDir);

    const seeded = await runDemoDatabaseSeed({
      store,
      hasher,
      encryption,
      fileStorage,
    });

    assert.ok(seeded.totalCourses >= 5);
    assert.ok(seeded.totalSessions >= 14);
    assert.ok(seeded.totalPublications >= 16);

    const service = createTeachMeService({
      store,
      hasher,
      encryption,
      fileStorage,
      verificationPepper: config.sessionSecret,
      demoMode: true,
    });

    const publicCourses = await service.listPublicCourses();
    assert.ok(publicCourses.length >= 3);

    const admin = await service.login({ identifiant: 'demo.admin', password: 'TeachMe_Admin!2026' });
    assert.equal(admin.role, 'SUPERADMIN');
    const demoOverview = await service.getDemoOverview(admin.id);
    assert.equal(demoOverview.enabled, true);
    assert.ok(demoOverview.elections.some((election) => election.status === 'OUVERTE'));

    const mahery = await service.login({ identifiant: 'mahery.raza', password: 'Mahery123456789' });
    assert.equal(mahery.identifiant, 'mahery.raza');

    const maheryLibrary = await service.listResources(mahery.id);
    assert.ok(maheryLibrary.owned.length >= 1);
    assert.ok(maheryLibrary.sharedWithMe.length >= 1);
    const downloaded = await service.downloadResource(mahery.id, maheryLibrary.owned[0]!.id);
    assert.ok(downloaded.buffer.toString('utf8').includes('Nombres complexes'));

    const maheryLearning = await service.getProfileLearning(mahery.id);
    assert.equal(maheryLearning.bulletins.length, 3);
    assert.ok(maheryLearning.badges.length >= 1);

    const maherySessions = await service.listSessions(mahery.id);
    assert.ok(maherySessions.some((session) => session.id === 'demo-live-terminale' && session.isSelectionne));

    await store.close();
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
