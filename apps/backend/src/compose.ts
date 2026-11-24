import { loadConfig } from '@/lib/config.js';
import { createApiRouter } from '@/routes/apiRouter.js';
import { createAesGcmEncryption, createPasswordHasher } from '@/lib/security/crypto.js';
import { createSessionTokenService } from '@/lib/security/sessionToken.js';
import { createLocalDevEmailService, createRegistrationEmailService } from '@/lib/emailService.js';
import { createTeachMeService } from '@/services/teachmeService.js';
import { createLocalFileStorage } from '@/lib/storage/fileStorage.js';
import {
  createGoogleDriveWorkspaceStorage,
  createLocalDriveWorkspaceStorage,
} from '@/lib/storage/googleDriveService.js';
import { createGitHubMediaStorage } from '@/lib/storage/githubMediaStorage.js';
import { createLocalPublicMediaStorage } from '@/lib/storage/localPublicMediaStorage.js';
import { createLocalFileDataStore, resolveLocalDatabasePath } from '@/models/localFileStore.js';
import { createPrismaDataStore } from '@/models/prismaStore.js';
import { runDemoDatabaseSeed } from '../seed/localDemoSeed.js';
import type { AppContainer } from '@/types/application.js';
import type { TeachMeServiceDeps } from '@/types/serviceDependencies.js';

export async function compose(env: NodeJS.ProcessEnv): Promise<AppContainer> {
  const config = loadConfig(env);
  const hasher = createPasswordHasher();
  const encryption = createAesGcmEncryption(config.bulletinKeyBase64);
  const fileStorage = createLocalFileStorage(config.storageLocalDir);
  const driveStorage = config.googleDrive
    ? createGoogleDriveWorkspaceStorage(config.googleDrive)
    : createLocalDriveWorkspaceStorage(fileStorage);
  const publicMediaStorage = config.githubMedia
    ? createGitHubMediaStorage(config.githubMedia)
    : (config.demoMode ? createLocalPublicMediaStorage(config.storageLocalDir) : null);
  const tokenService = createSessionTokenService(config.sessionSecret);
  const store = config.isLocalFileDb
    ? await createLocalFileDataStore({ filePath: resolveLocalDatabasePath(config.databaseUrl) })
    : await createPrismaDataStore({ databaseUrl: config.databaseUrl });

  if (config.demoMode && config.isLocalFileDb) {
    const existing = await store.read();
    if (existing.users.length === 0) {
      await runDemoDatabaseSeed({ store, hasher, encryption, fileStorage });
    }
  }

  const serviceDeps: TeachMeServiceDeps = {
    store,
    hasher,
    encryption,
    fileStorage,
    driveStorage,
    verificationPepper: config.sessionSecret,
    publicMediaStorage,
    demoMode: config.demoMode,
    emailVerificationEnabled: config.emailVerificationEnabled,
  };
  const service = createTeachMeService(serviceDeps);
  const emailService = config.smtp
    ? createRegistrationEmailService(config)
    : (config.demoMode ? createLocalDevEmailService() : createRegistrationEmailService(config));
  const apiRouter = createApiRouter({
    service,
    emailService,
    tokenService,
    maxUploadBytes: config.maxUploadBytes,
    isProduction: config.nodeEnv === 'production',
    demoMode: config.demoMode,
    emailVerificationEnabled: config.emailVerificationEnabled,
    storageLocalDir: config.storageLocalDir,
  });

  return {
    config,
    store,
    tokenService,
    service,
    apiRouter,
  };
}
