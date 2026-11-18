import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import type { DataStore } from '../store/jsonStore.js';

export type TeachMeServiceDeps = {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
  randomSource?: () => number;
  demoMode?: boolean;
};
