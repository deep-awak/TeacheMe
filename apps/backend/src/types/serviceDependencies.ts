import type { EncryptionService, PasswordHasher } from './security.js';
import type { FileStorage, PublicMediaStorage } from './storage.js';
import type { DataStore } from './database.js';

export type TeachMeServiceDeps = {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
  verificationPepper: string;
  publicMediaStorage?: PublicMediaStorage | null;
  randomSource?: () => number;
  demoMode?: boolean;
};
