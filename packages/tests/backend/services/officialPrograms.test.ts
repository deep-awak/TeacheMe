import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createEmptyTeachMeDatabase, normalizeTeachMeDatabase } from '@/models/jsonStore.js';
import { createOfficialProgramStorage } from '@/modules/programs/officalProgramStorage.js';
import { resolveCurriculumYouTubeVideo } from '@/modules/programs/youtubeVideoSearch.js';
import type { DriveWorkspaceStorage, PublicMediaStorage } from '@/types/storage.js';

test('normalizeTeachMeDatabase reconciles legacy cls-men-11eme programs onto canonical CP class', () => {
  const db = createEmptyTeachMeDatabase();
  db.classes.push({
    id: 'cls-men-11eme',
    nom: '11ème',
    niveau: 'Primaire',
    createdAt: '2026-11-25T00:00:00.000Z',
  });
  db.officialPrograms.push({
    id: 'official-11eme',
    classeId: 'cls-men-11eme',
    classeNom: '11ème',
    niveau: 'Primaire',
    sourceUrl: 'https://www.education.gov.mg/repartition-11eme.pdf',
    storagePath: 'github:https://raw.githubusercontent.com/example/11eme.pdf',
    downloadName: '11ème.pdf',
    updatedAt: '2026-11-25T00:00:00.000Z',
    status: 'INDEXE',
    extractedTextLength: 100,
    chunkCount: 1,
    error: null,
    publicationStatus: 'NON_ANALYSE',
    plan: null,
    publishedAt: null,
  });
  db.officialProgramChunks.push({
    id: 'chunk-1',
    programId: 'official-11eme',
    classeId: 'cls-men-11eme',
    classeNom: '11ème',
    niveau: 'Primaire',
    matiere: 'Mathématiques',
    content: 'Nombres entiers',
  });

  const normalized = normalizeTeachMeDatabase(db);
  assert.equal(normalized.officialPrograms[0]?.classeId, 'cls-primaire-cp');
  assert.equal(normalized.officialPrograms[0]?.classeNom, 'CP');
  assert.equal(normalized.officialProgramChunks[0]?.classeId, 'cls-primaire-cp');
  assert.equal(normalized.classes.some((c) => c.id === 'cls-men-11eme'), false);
});

test('OfficialProgramStorage falls back cleanly from Drive quota error to GitHub and local storage', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'teachme-prog-storage-'));
  try {
    const failingDrive = {
      isGoogleDrive: true,
      findOrCreateFolder: async () => 'folder-id',
      uploadFileStream: async () => {
        throw new Error('Service Accounts do not have storage quota.');
      },
    } as unknown as DriveWorkspaceStorage;

    const githubStorage: PublicMediaStorage = {
      put: async () => ({
        path: 'teachme/pdf/sample.pdf',
        url: 'https://raw.githubusercontent.com/org/repo/main/teachme/pdf/sample.pdf',
      }),
    };

    const withGithub = createOfficialProgramStorage(tempRoot, failingDrive, 'root-drive', githubStorage);
    const githubLocation = await withGithub.put('Primaire', 'CP', Buffer.from('%PDF-1.4\n'));
    assert.equal(
      githubLocation,
      'github:https://raw.githubusercontent.com/org/repo/main/teachme/pdf/sample.pdf',
    );

    const localOnly = createOfficialProgramStorage(tempRoot, failingDrive, 'root-drive', null);
    const localLocation = await localOnly.put('Primaire', 'CP', Buffer.from('%PDF-1.4\n'));
    assert.ok(localLocation.startsWith(path.resolve(tempRoot, 'programmes-officiels')));
    const loaded = await localOnly.get(localLocation);
    assert.equal(loaded.toString('utf8'), '%PDF-1.4\n');
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('resolveCurriculumYouTubeVideo returns null safely when network fetch fails', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error('offline');
  }) as typeof fetch;
  try {
    const result = await resolveCurriculumYouTubeVideo({
      matiere: 'Mathématiques',
      chapitre: 'Fractions',
      classeNom: 'CM2',
    });
    assert.equal(result, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
