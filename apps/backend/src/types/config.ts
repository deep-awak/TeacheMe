import type { GitHubMediaConfig } from '@/types/storage.js';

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
  demoMode: boolean;
}>;
