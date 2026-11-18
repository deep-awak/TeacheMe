import crypto from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
);
const optionalSecret = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
);

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  SESSION_SECRET: z.string().min(16).optional(),
  BULLETIN_ENCRYPTION_KEY: z.string().optional(),
  STORAGE_LOCAL_DIR: z.string().default(path.resolve(process.cwd(), 'data/uploads')),
  DATABASE_URL: z.string().url(),
  APP_URL: z.string().url().default('http://localhost:5173'),
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z.enum(['true', 'false']).optional(),
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASSWORD: optionalSecret,
  SMTP_FROM: optionalNonEmptyString,
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(250).default(50),
  GITHUB_MEDIA_OWNER: optionalNonEmptyString,
  GITHUB_MEDIA_REPO: optionalNonEmptyString,
  GITHUB_MEDIA_BRANCH: optionalNonEmptyString,
  GITHUB_MEDIA_TOKEN: optionalSecret,
});

export type AppConfig = Readonly<{
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  sessionSecret: string;
  bulletinKeyBase64: string;
  storageLocalDir: string;
  databaseUrl: string;
  appUrl: string;
  smtpHost: string | null;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string | null;
  smtpPassword: string | null;
  smtpFrom: string | null;
  maxUploadBytes: number;
  githubMedia: {
    owner: string;
    repo: string;
    branch: string;
    token: string;
  } | null;
  demoMode: boolean;
}>;

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = EnvSchema.parse(env);
  const hasGitHubMediaConfig = Boolean(
    parsed.GITHUB_MEDIA_OWNER || parsed.GITHUB_MEDIA_REPO || parsed.GITHUB_MEDIA_TOKEN,
  );
  if (
    hasGitHubMediaConfig &&
    (!parsed.GITHUB_MEDIA_OWNER || !parsed.GITHUB_MEDIA_REPO || !parsed.GITHUB_MEDIA_TOKEN)
  ) {
    throw new Error('GITHUB_MEDIA_OWNER, GITHUB_MEDIA_REPO et GITHUB_MEDIA_TOKEN doivent être définis ensemble.');
  }
  if (parsed.NODE_ENV === 'production') {
    if (!parsed.SESSION_SECRET || parsed.SESSION_SECRET.length < 32) {
      throw new Error('SESSION_SECRET doit contenir au moins 32 caractères en production.');
    }
    if (!parsed.BULLETIN_ENCRYPTION_KEY) {
      throw new Error('BULLETIN_ENCRYPTION_KEY est obligatoire en production.');
    }
    if (!parsed.SMTP_HOST || !parsed.SMTP_FROM) {
      throw new Error('SMTP_HOST et SMTP_FROM sont obligatoires en production.');
    }
    if (!parsed.APP_URL.startsWith('https://')) {
      throw new Error('APP_URL doit utiliser HTTPS en production.');
    }
  }
  if (
    parsed.NODE_ENV === 'production' &&
    Boolean(parsed.SMTP_USER) !== Boolean(parsed.SMTP_PASSWORD)
  ) {
    throw new Error('SMTP_USER et SMTP_PASSWORD doivent être définis ensemble.');
  }

  // Keep encrypted data usable across local restarts without embedding production secrets.
  const localDevelopmentKey = crypto
    .createHash('sha256')
    .update('teachme-enfants-du-soleil-local-dev-bulletin-key')
    .digest('base64');

  const bulletinKeyBase64 = parsed.BULLETIN_ENCRYPTION_KEY ?? localDevelopmentKey;
  const keyBytes = Buffer.from(bulletinKeyBase64, 'base64');
  if (keyBytes.length !== 32) {
    throw new Error('BULLETIN_ENCRYPTION_KEY doit contenir exactement 32 octets encodés en base64.');
  }

  const sessionSecret = parsed.SESSION_SECRET ??
    crypto.randomBytes(32).toString('hex');
  const databaseHost = new URL(parsed.DATABASE_URL).hostname;
  const demoMode =
    parsed.NODE_ENV === 'development' &&
    ['localhost', '127.0.0.1', '::1', '[::1]'].includes(databaseHost);

  return Object.freeze({
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    sessionSecret,
    bulletinKeyBase64,
    storageLocalDir: parsed.STORAGE_LOCAL_DIR,
    databaseUrl: parsed.DATABASE_URL,
    appUrl: parsed.APP_URL.replace(/\/+$/, ''),
    smtpHost: parsed.SMTP_HOST ?? null,
    smtpPort: parsed.SMTP_PORT,
    smtpSecure: parsed.SMTP_SECURE === 'true' || (parsed.SMTP_SECURE === undefined && parsed.SMTP_PORT === 465),
    smtpUser: parsed.SMTP_USER ?? null,
    smtpPassword: parsed.SMTP_PASSWORD ?? null,
    smtpFrom: parsed.SMTP_FROM ?? null,
    maxUploadBytes: parsed.MAX_UPLOAD_MB * 1024 * 1024,
    githubMedia: hasGitHubMediaConfig
      ? {
          owner: parsed.GITHUB_MEDIA_OWNER!,
          repo: parsed.GITHUB_MEDIA_REPO!,
          branch: parsed.GITHUB_MEDIA_BRANCH ?? 'main',
          token: parsed.GITHUB_MEDIA_TOKEN!,
        }
      : null,
    demoMode,
  });
}
