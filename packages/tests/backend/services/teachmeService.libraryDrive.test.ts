import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from '@/lib/config.js';
import { ForbiddenError, ValidationError } from '@/lib/errors.js';
import type { DriveWorkspaceStorage } from '@/types/storage.js';
import { createEmptyTeachMeDatabase } from '@/models/jsonStore.js';
import { createTeachMeService } from '@/services/teachmeService.js';
import type { DataStore, StoredUser, TeachMeDatabase } from '@/types/database.js';

function createLibraryDriveTestHarness() {
  let database = createEmptyTeachMeDatabase();
  const files = new Map<string, Buffer>();
  const driveCalls: Array<{ op: string; args: unknown[] }> = [];

  const addUser = (
    id: string,
    role: StoredUser['role'],
    statut: StoredUser['statut'] = 'VALIDE',
  ): void => {
    database.users.push({
      id,
      identifiant: id,
      emailFoyer: `${id}@example.test`,
      nomComplet: `Utilisateur ${id}`,
      passwordHash: 'hash',
      role,
      statut,
      classeId: role === 'SUPERADMIN' ? null : 'cls-college-3e',
      bio: '',
      createdAt: new Date().toISOString(),
      emailVerifiedAt: statut === 'VALIDE' ? new Date().toISOString() : null,
      requiresEmailVerification: false,
    });
  };

  addUser('admin', 'SUPERADMIN');
  addUser('student-one', 'ETUDIANT_EXTERNE');
  addUser('student-two', 'ETUDIANT_EXTERNE');
  addUser('student-three', 'ETUDIANT_EXTERNE');
  addUser('student-pending', 'ETUDIANT_EXTERNE', 'EN_ATTENTE');

  const store: DataStore = {
    read: async () => structuredClone(database),
    update: async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
      const next = structuredClone(database);
      const result = await mutator(next);
      database = next;
      return result;
    },
    close: async () => {},
  };

  let seq = 0;
  const mockDriveStorage: DriveWorkspaceStorage = {
    isGoogleDrive: true,
    ensureUserWorkspace: async (userId, existingRoot, existingSubs = {}) => {
      driveCalls.push({ op: 'ensureUserWorkspace', args: [userId] });
      return {
        rootFolderId: existingRoot ?? `gdrive-root-${userId}`,
        subfolders: {
          lessons: existingSubs.lessons ?? `gdrive-lessons-${userId}`,
          exercices: existingSubs.exercices ?? `gdrive-exercices-${userId}`,
          livres: existingSubs.livres ?? `gdrive-livres-${userId}`,
          audio: existingSubs.audio ?? `gdrive-audio-${userId}`,
        },
      };
    },
    createFolder: async (name, parentId) => {
      seq += 1;
      const id = `gdrive-folder-${seq}`;
      driveCalls.push({ op: 'createFolder', args: [name, parentId, id] });
      return id;
    },
    findOrCreateFolder: async (name, parentId) => {
      seq += 1;
      const id = `gdrive-folder-${seq}`;
      driveCalls.push({ op: 'findOrCreateFolder', args: [name, parentId, id] });
      return id;
    },
    renameItem: async (driveItemId, newName, rootId) => {
      if (driveItemId === rootId) {
        throw new ForbiddenError('Le dossier racine ne peut pas être renommé.');
      }
      driveCalls.push({ op: 'renameItem', args: [driveItemId, newName] });
    },
    moveItem: async (driveItemId, targetParentId, prevParentId, rootId) => {
      if (driveItemId === rootId) {
        throw new ForbiddenError('Le dossier racine ne peut pas être déplacé.');
      }
      driveCalls.push({ op: 'moveItem', args: [driveItemId, targetParentId, prevParentId] });
    },
    deleteItem: async (driveItemId, rootId) => {
      if (driveItemId === rootId) {
        throw new ForbiddenError('Le dossier racine ne peut pas être supprimé.');
      }
      driveCalls.push({ op: 'deleteItem', args: [driveItemId] });
    },
    uploadFileStream: async ({ buffer, fileName, parentDriveFolderId }) => {
      seq += 1;
      const driveFileId = `gdrive-file-${seq}`;
      files.set(driveFileId, Buffer.from(buffer));
      driveCalls.push({ op: 'uploadFileStream', args: [fileName, parentDriveFolderId, driveFileId] });
      return {
        driveFileId,
        storageKey: driveFileId,
        sizeBytes: buffer.byteLength,
      };
    },
    getFileStream: async ({ driveFileId, storageKey }) => {
      const key = driveFileId ?? storageKey ?? '';
      const data = files.get(key) ?? Buffer.alloc(0);
      const { Readable } = await import('node:stream');
      return { stream: Readable.from(data), sizeBytes: data.byteLength };
    },
  };

  const service = createTeachMeService({
    store,
    hasher: { hash: async () => 'hash', verify: async () => true },
    encryption: {
      encrypt: () => ({ payload: 'encrypted', fingerprint: 'fp' }),
      decrypt: (payload) => payload,
    },
    fileStorage: {
      put: async (buf) => {
        seq += 1;
        const key = `local-${seq}`;
        files.set(key, Buffer.from(buf));
        return key;
      },
      getBuffer: async (key) => files.get(key) ?? Buffer.alloc(0),
      delete: async (key) => {
        files.delete(key);
      },
      exists: async (key) => files.has(key),
    },
    driveStorage: mockDriveStorage,
    verificationPepper: 'test-pepper',
  });

  return { service, store, driveCalls };
}

test('loadConfig validates Google Drive Service Account variables and normalizes newlines', () => {
  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: 'development',
        GOOGLE_DRIVE_CLIENT_EMAIL: 'sa@project.iam.gserviceaccount.com',
      }),
    /GOOGLE_DRIVE_CLIENT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY et GOOGLE_DRIVE_ROOT_PARENT_ID/,
  );

  const cfg = loadConfig({
    NODE_ENV: 'development',
    GOOGLE_DRIVE_CLIENT_EMAIL: 'sa@project.iam.gserviceaccount.com',
    GOOGLE_DRIVE_PRIVATE_KEY: 'line1\\nline2',
    GOOGLE_DRIVE_ROOT_PARENT_ID: 'root-parent-123',
  });
  assert.equal(cfg.googleDrive?.clientEmail, 'sa@project.iam.gserviceaccount.com');
  assert.equal(cfg.googleDrive?.privateKey, 'line1\nline2');
  assert.equal(cfg.googleDrive?.rootParentId, 'root-parent-123');
});

test('library workspace creates user_<id> root + 4 default subfolders, protects root, and allows renaming defaults', async () => {
  const { service, driveCalls } = createLibraryDriveTestHarness();

  const initial = await service.listResources('student-one');
  assert.ok(initial.rootFolderId);
  const root = initial.folders.find((f) => f.isRoot);
  assert.ok(root);
  assert.equal(root.nom, 'user_student-one');
  assert.equal(root.driveFolderId, 'gdrive-root-student-one');

  const defaultNames = initial.folders
    .filter((f) => !f.isRoot && f.isDefault)
    .map((f) => f.nom)
    .sort();
  assert.deepEqual(defaultNames, ['audio', 'exercices', 'lessons', 'livres']);

  // Root folder cannot be renamed, moved, or deleted
  await assert.rejects(
    service.updateLibraryFolder('student-one', root.id, { nom: 'hack' }),
    ForbiddenError,
  );
  await assert.rejects(
    service.deleteLibraryFolder('student-one', root.id),
    ForbiddenError,
  );

  // Student CAN rename any of the 4 default subfolders without duplicating defaults
  const lessonsFolder = initial.folders.find((f) => f.defaultKey === 'lessons');
  assert.ok(lessonsFolder);
  const renamedLessons = await service.updateLibraryFolder('student-one', lessonsFolder.id, {
    nom: 'Mes Cours Maths',
  });
  assert.equal(renamedLessons.nom, 'Mes Cours Maths');
  assert.ok(
    driveCalls.some(
      (c) => c.op === 'renameItem' && c.args[0] === lessonsFolder.driveFolderId && c.args[1] === 'Mes Cours Maths',
    ),
  );

  const afterRename = await service.listResources('student-one');
  assert.equal(afterRename.folders.filter((f) => !f.isRoot).length, 4);
  assert.ok(afterRename.folders.some((f) => f.id === lessonsFolder.id && f.nom === 'Mes Cours Maths'));

  // Nested subfolder creation + cycle prevention
  const subFolder = await service.createLibraryFolder('student-one', {
    nom: 'Algèbre',
    parentId: lessonsFolder.id,
  });
  assert.equal(subFolder.parentId, lessonsFolder.id);
  await assert.rejects(
    service.updateLibraryFolder('student-one', lessonsFolder.id, { parentId: subFolder.id }),
    ValidationError,
  );
});

test('library enforces 3-level visibility (PRIVATE, SHARED_WITH_USERS, PUBLIC_PLATFORM) and audio upload', async () => {
  const { service } = createLibraryDriveTestHarness();
  const initial = await service.listResources('student-one');
  const audioFolder = initial.folders.find((f) => f.defaultKey === 'audio');
  assert.ok(audioFolder);

  // Upload MP3 audio (ID3 magic bytes) as PRIVATE
  const mp3Buffer = Buffer.concat([Buffer.from('ID3', 'ascii'), Buffer.from([0x03, 0x00, 0x01, 0x02])]);
  const audioResource = await service.uploadResource('student-one', {
    titre: 'Prononciation anglais',
    matiere: 'Anglais',
    courseId: null,
    folderId: audioFolder.id,
    originalName: 'prononciation.mp3',
    mimeType: 'audio/mpeg',
    buffer: mp3Buffer,
  });
  assert.equal(audioResource.type, 'AUDIO');
  assert.equal(audioResource.visibility, 'PRIVATE');

  // PRIVATE: only owner can download
  await assert.rejects(
    service.downloadResource('student-two', audioResource.id),
    ForbiddenError,
  );
  const ownerDownload = await service.downloadResource('student-one', audioResource.id);
  assert.equal(ownerDownload.buffer.subarray(0, 3).toString('ascii'), 'ID3');

  // Non-owner cannot rename, move, delete, or change visibility
  await assert.rejects(
    service.updateResource('student-two', audioResource.id, { fileName: 'pirate.mp3' }),
    ForbiddenError,
  );
  await assert.rejects(
    service.updateResourceVisibility('student-two', audioResource.id, { visibility: 'PUBLIC_PLATFORM' }),
    ForbiddenError,
  );
  await assert.rejects(
    service.deleteResource('student-two', audioResource.id),
    ForbiddenError,
  );

  // Owner renames and moves file
  const livresFolder = initial.folders.find((f) => f.defaultKey === 'livres');
  assert.ok(livresFolder);
  const updated = await service.updateResource('student-one', audioResource.id, {
    fileName: 'audio-chapitre-1.mp3',
    folderId: livresFolder.id,
  });
  assert.equal(updated.fileName, 'audio-chapitre-1.mp3');
  assert.equal(updated.folderId, livresFolder.id);

  // SHARED_WITH_USERS: student-two allowed, student-three denied
  const shared = await service.updateResourceVisibility('student-one', audioResource.id, {
    visibility: 'SHARED_WITH_USERS',
    sharedWithIdentifiants: ['student-two'],
  });
  assert.equal(shared.visibility, 'SHARED_WITH_USERS');
  assert.deepEqual(shared.sharedWithIdentifiants, ['student-two']);

  const studentTwoSharedList = await service.listResources('student-two', { scope: 'shared' });
  assert.equal(studentTwoSharedList.counts.sharedWithMe, 1);
  const studentTwoDownload = await service.downloadResource('student-two', audioResource.id);
  assert.equal(studentTwoDownload.fileName, 'audio-chapitre-1.mp3');
  await assert.rejects(
    service.downloadResource('student-three', audioResource.id),
    ForbiddenError,
  );

  // Unshare reverts to PRIVATE when empty
  const unshared = await service.unshareResource('student-one', audioResource.id, 'student-two');
  assert.equal(unshared.visibility, 'PRIVATE');
  await assert.rejects(
    service.downloadResource('student-two', audioResource.id),
    ForbiddenError,
  );

  // PUBLIC_PLATFORM: all validated authenticated students can list and download; pending user blocked
  await service.updateResourceVisibility('student-one', audioResource.id, {
    visibility: 'PUBLIC_PLATFORM',
  });
  const publicListForThree = await service.listResources('student-three', { scope: 'public' });
  assert.equal(publicListForThree.counts.publicPlatform, 1);
  const downloadForThree = await service.downloadResource('student-three', audioResource.id);
  assert.equal(downloadForThree.fileName, 'audio-chapitre-1.mp3');
  await assert.rejects(
    service.downloadResource('student-pending', audioResource.id),
    ForbiddenError,
  );
});
