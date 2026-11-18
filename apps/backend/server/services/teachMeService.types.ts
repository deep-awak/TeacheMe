import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import type { PublicMediaStorage } from '../storage/githubMediaStorage.js';
import type { DataStore } from '../store/jsonStore.js';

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
