import { loadConfig, type AppConfig } from './config.js';
import { createApiRouter } from './routes/apiRouter.js';
import { createAesGcmEncryption, createPasswordHasher } from './security/crypto.js';
import { createSessionTokenService, type SessionTokenService } from './security/sessionToken.js';
import { createRegistrationEmailService } from './services/emailService.js';
import { createTeachMeService, type TeachMeService } from './services/teachmeService.js';
import { createLocalFileStorage } from './storage/fileStorage.js';
import { createGitHubMediaStorage } from './storage/githubMediaStorage.js';
import type { DataStore } from './store/jsonStore.js';
import { createPrismaDataStore } from './store/prismaStore.js';

export type AppContainer = {
  config: AppConfig;
  store: DataStore;
  tokenService: SessionTokenService;
  service: TeachMeService;
  apiRouter: ReturnType<typeof createApiRouter>;
};

export async function compose(env: NodeJS.ProcessEnv): Promise<AppContainer> {
  const config = loadConfig(env);
  const hasher = createPasswordHasher();
  const encryption = createAesGcmEncryption(config.bulletinKeyBase64);
  const fileStorage = createLocalFileStorage(config.storageLocalDir);
  const publicMediaStorage = config.githubMedia
    ? createGitHubMediaStorage(config.githubMedia)
    : null;
  const tokenService = createSessionTokenService(config.sessionSecret);
  const store = await createPrismaDataStore({
    databaseUrl: config.databaseUrl,
  });
  const service = createTeachMeService({
    store,
    hasher,
    encryption,
    fileStorage,
    verificationPepper: config.sessionSecret,
    publicMediaStorage,
    demoMode: config.demoMode,
  });
  const emailService = createRegistrationEmailService(config);
  const apiRouter = createApiRouter({
    service,
    emailService,
    tokenService,
    maxUploadBytes: config.maxUploadBytes,
    isProduction: config.nodeEnv === 'production',
    demoMode: config.demoMode,
  });

  return {
    config,
    store,
    tokenService,
    service,
    apiRouter,
  };
}
