import type { GitHubMediaConfig, GoogleDriveConfig } from '@/types/storage.js';

export type AppConfig = Readonly<{
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  sessionSecret: string;
  bulletinKeyBase64: string;
  storageLocalDir: string;
  databaseUrl: string;
  isLocalFileDb: boolean;
  appUrl: string;
  resendApiKey: string | null;
  resendFromEmail: string | null;
  maxUploadBytes: number;
  githubMedia: GitHubMediaConfig | null;
  googleDrive: GoogleDriveConfig | null;
  demoMode: boolean;
}>;
