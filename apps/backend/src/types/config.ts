import type { GitHubMediaConfig, GoogleDriveConfig } from '@/types/storage.js';

export type SmtpConfig = Readonly<{
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
}>;

export type GoogleOAuthConfig = Readonly<{
  clientId: string;
  clientSecret: string;
}>;

export type AppConfig = Readonly<{
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  sessionSecret: string;
  bulletinKeyBase64: string;
  storageLocalDir: string;
  databaseUrl: string;
  isLocalFileDb: boolean;
  appUrl: string;
  emailVerificationEnabled: boolean;
  smtp: SmtpConfig | null;
  googleOAuth: GoogleOAuthConfig | null;
  maxUploadBytes: number;
  githubMedia: GitHubMediaConfig | null;
  googleDrive: GoogleDriveConfig | null;
  demoMode: boolean;
}>;
