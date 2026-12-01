import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import express from 'express';
import { vi } from 'vitest';
import { createAesGcmEncryption, createPasswordHasher } from '@/lib/security/crypto.js';
import { createGoogleOAuthHelper } from '@/lib/security/googleOAuth.js';
import { createSessionTokenService } from '@/lib/security/sessionToken.js';
import { createLocalDriveWorkspaceStorage } from '@/lib/storage/googleDriveService.js';
import { createEmptyTeachMeDatabase, assignStudentToClassGroup } from '@/models/jsonStore.js';
import { createApiRouter } from '@/routes/apiRouter.js';
import { errorController } from '@/controllers/errorController.js';
import { createTeachMeService } from '@/services/teachmeService.js';
import type { DataStore, StoredUser, TeachMeDatabase } from '@/types/database.js';
import type { RegistrationEmailService } from '@/types/services.js';
import type { FileStorage, PublicMediaStorage } from '@/types/storage.js';

export type TestAppOptions = {
  googleOAuthConfigured?: boolean;
  emailVerificationEnabled?: boolean;
  demoMode?: boolean;
  isProduction?: boolean;
  maxUploadBytes?: number;
};

export const TEST_SESSION_SECRET = 'vitest-session-secret-key-at-least-32-characters';
export const TEST_AES_KEY_BASE64 = crypto
  .createHash('sha256')
  .update('vitest-bulletin-aes-256-gcm-key')
  .digest('base64');

export function createInMemoryFileStorage(): FileStorage {
  const objects = new Map<string, Buffer>();
  return {
    async put(buffer, extension) {
      const cleanExt = extension.replace(/[^a-zA-Z0-9.]/g, '');
      const key = `${crypto.randomUUID()}${cleanExt.startsWith('.') ? cleanExt : `.${cleanExt}`}`;
      objects.set(key, Buffer.from(buffer));
      return key;
    },
    async getBuffer(storageKey) {
      const found = objects.get(storageKey);
      if (!found) throw new Error(`Missing test file ${storageKey}`);
      return Buffer.from(found);
    },
    async delete(storageKey) {
      objects.delete(storageKey);
    },
    async exists(storageKey) {
      return objects.has(storageKey);
    },
  };
}

export async function createTestApp(options: TestAppOptions = {}) {
  const {
    googleOAuthConfigured = true,
    emailVerificationEnabled = false,
    demoMode = false,
    isProduction = false,
    maxUploadBytes = 5 * 1024 * 1024,
  } = options;

  let database = createEmptyTeachMeDatabase();
  const hasher = createPasswordHasher();
  const defaultPasswordHash = await hasher.hash('MotDePasseTest!2026');

  const seedUser = (
    id: string,
    role: StoredUser['role'],
    classeId: string | null,
    statut: StoredUser['statut'] = 'VALIDE',
  ) => {
    const user: StoredUser = {
      id,
      identifiant: id,
      emailFoyer: `${id}@teachme.test`,
      nomComplet: `Compte ${id}`,
      passwordHash: defaultPasswordHash,
      role,
      statut,
      classeId,
      bio: '',
      createdAt: new Date().toISOString(),
      emailVerifiedAt: statut === 'VALIDE' ? new Date().toISOString() : null,
      requiresEmailVerification: false,
      requiresPasswordSetup: false,
      pendingPasswordValidation: false,
    };
    database.users.push(user);
    if (classeId && statut === 'VALIDE') {
      assignStudentToClassGroup(database, user);
    }
  };

  seedUser('admin', 'SUPERADMIN', null);
  seedUser('student-one', 'ETUDIANT_EXTERNE', 'cls-college-3e');
  seedUser('student-two', 'ETUDIANT_EXTERNE', 'cls-college-3e');
  seedUser('beneficiary-one', 'ETUDIANT_BENEFICIAIRE', 'cls-college-3e');
  seedUser('student-other', 'ETUDIANT_EXTERNE', 'cls-lycee-terminale');
  seedUser('suspended-user', 'ETUDIANT_EXTERNE', 'cls-college-3e', 'SUSPENDU');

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

  const fileStorage = createInMemoryFileStorage();
  const driveStorage = createLocalDriveWorkspaceStorage(fileStorage);
  const encryption = createAesGcmEncryption(TEST_AES_KEY_BASE64);
  const tokenService = createSessionTokenService(TEST_SESSION_SECRET);
  const googleOAuth = createGoogleOAuthHelper({
    sessionSecret: TEST_SESSION_SECRET,
    appUrl: 'https://teachme.example.test',
    ...(googleOAuthConfigured
      ? { clientId: 'mock-google-client-id', clientSecret: 'mock-google-client-secret' }
      : {}),
  });

  const publicMediaStorage: PublicMediaStorage = {
    put: vi.fn(async (_buffer, folder, extension) => ({
      path: `teachme/${folder}/${crypto.randomUUID()}.${extension}`,
      url: `https://cdn.example.test/${folder}/asset.${extension}`,
    })),
  };

  const emailService: RegistrationEmailService = {
    isLocalMock: true,
    sendVerification: vi.fn(async () => {}),
  };

  const service = createTeachMeService({
    store,
    hasher,
    encryption,
    fileStorage,
    driveStorage,
    verificationPepper: TEST_SESSION_SECRET,
    publicMediaStorage,
    demoMode,
    emailVerificationEnabled,
    officialStorageRoot: '/tmp/teachme-vitest-official',
  });

  const apiRouter = createApiRouter({
    service,
    emailService,
    tokenService,
    googleOAuth,
    maxUploadBytes,
    isProduction,
    demoMode,
    emailVerificationEnabled,
    storageLocalDir: '/tmp/teachme-vitest-storage',
  });

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRouter);
  app.use('/api', errorController);

  const issueCookie = (userId: string) => `teachme_session=${tokenService.sign(userId)}`;

  return {
    app,
    store,
    service,
    hasher,
    encryption,
    tokenService,
    googleOAuth,
    emailService,
    publicMediaStorage,
    issueCookie,
  };
}
