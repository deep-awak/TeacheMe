import type { EncryptionService, PasswordHasher } from '@/types/security.js';
import type { FileStorage, PublicMediaStorage } from '@/types/storage.js';
import type { DataStore } from '@/types/database.js';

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
