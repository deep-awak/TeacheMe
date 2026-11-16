import { loadConfig, type AppConfig } from './config.js';
import { createApiRouter } from './routes/apiRouter.js';
import { createAesGcmEncryption, createPasswordHasher } from './security/crypto.js';
import { createSessionTokenService, type SessionTokenService } from './security/sessionToken.js';
import { createTeachMeService, type TeachMeService } from './services/teachmeService.js';
import { createLocalFileStorage } from './storage/fileStorage.js';
import { createJsonDataStore, type DataStore } from './store/jsonStore.js';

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
  const tokenService = createSessionTokenService(config.sessionSecret);
  const store = await createJsonDataStore({
    filePath: config.dataFilePath,
    hasher,
    encryption,
    fileStorage,
  });
  const service = createTeachMeService({
    store,
    hasher,
    encryption,
    fileStorage,
  });
  const apiRouter = createApiRouter({
    service,
    tokenService,
    maxUploadBytes: config.maxUploadBytes,
    isProduction: config.nodeEnv === 'production',
  });

  return {
    config,
    store,
    tokenService,
    service,
    apiRouter,
  };
}
