import type { EncryptionService, PasswordHasher } from '@/types/security.js';
import type { DriveWorkspaceStorage, FileStorage, PublicMediaStorage } from '@/types/storage.js';
import type { DataStore } from '@/types/database.js';

export type TeachMeServiceDeps = {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
  driveStorage?: DriveWorkspaceStorage;
  verificationPepper: string;
  publicMediaStorage?: PublicMediaStorage | null;
  randomSource?: () => number;
  demoMode?: boolean;
  emailVerificationEnabled?: boolean;
  officialStorageRoot?: string;
  officialDriveRootParentId?: string;
};
