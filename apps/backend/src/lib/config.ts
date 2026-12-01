import crypto from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import type { AppConfig } from '@/types/config.js';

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
  NGINX_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  DEFAULT_APP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SESSION_SECRET: z.string().min(16).optional(),
  BULLETIN_ENCRYPTION_KEY: z.string().optional(),
  STORAGE_LOCAL_DIR: z.string().default(path.resolve(process.cwd(), 'data/uploads')),
  DATABASE_URL: optionalNonEmptyString,
  LOCAL_DB: optionalNonEmptyString,
  APP_URL: z.string().url().default('http://localhost:3000'),
  EMAIL_VERIFICATION_ENABLED: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.enum(['true', 'false']).default('false'),
  ),
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASS: optionalSecret,
  SMTP_FROM_EMAIL: optionalNonEmptyString,
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(250).default(50),
  GITHUB_MEDIA_OWNER: optionalNonEmptyString,
  GITHUB_MEDIA_REPO: optionalNonEmptyString,
  GITHUB_MEDIA_BRANCH: optionalNonEmptyString,
  GITHUB_MEDIA_TOKEN: optionalSecret,
  GOOGLE_CLIENT_ID: optionalNonEmptyString,
  GOOGLE_CLIENT_SECRET: optionalSecret,
  GOOGLE_DRIVE_CLIENT_EMAIL: optionalNonEmptyString,
  GOOGLE_DRIVE_PRIVATE_KEY: optionalSecret,
  GOOGLE_DRIVE_ROOT_PARENT_ID: optionalNonEmptyString,
});

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = EnvSchema.parse(env);
  const rawDatabaseUrl = parsed.LOCAL_DB === 'true' && parsed.NODE_ENV !== 'production'
    ? 'file://./data/teachme-local.json'
    : (parsed.DATABASE_URL ?? (parsed.NODE_ENV !== 'production' ? 'file://./data/teachme-local.json' : undefined));
  if (!rawDatabaseUrl) {
    throw new Error('DATABASE_URL est obligatoire en production.');
  }
  let parsedDatabaseUrl: URL;
  try {
    parsedDatabaseUrl = new URL(rawDatabaseUrl);
  } catch {
    throw new Error('DATABASE_URL doit être une URL valide.');
  }
  const isLocalFileDb = parsedDatabaseUrl.protocol === 'file:';

  const hasGitHubMediaConfig = Boolean(
    parsed.GITHUB_MEDIA_OWNER || parsed.GITHUB_MEDIA_REPO || parsed.GITHUB_MEDIA_TOKEN,
  );
  if (
    hasGitHubMediaConfig &&
    (!parsed.GITHUB_MEDIA_OWNER || !parsed.GITHUB_MEDIA_REPO || !parsed.GITHUB_MEDIA_TOKEN)
  ) {
    throw new Error('GITHUB_MEDIA_OWNER, GITHUB_MEDIA_REPO et GITHUB_MEDIA_TOKEN doivent être définis ensemble.');
  }

  const hasGoogleDriveConfig = Boolean(
    parsed.GOOGLE_DRIVE_CLIENT_EMAIL || parsed.GOOGLE_DRIVE_PRIVATE_KEY || parsed.GOOGLE_DRIVE_ROOT_PARENT_ID,
  );
  if (
    hasGoogleDriveConfig &&
    (!parsed.GOOGLE_DRIVE_CLIENT_EMAIL || !parsed.GOOGLE_DRIVE_PRIVATE_KEY || !parsed.GOOGLE_DRIVE_ROOT_PARENT_ID)
  ) {
    throw new Error('GOOGLE_DRIVE_CLIENT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY et GOOGLE_DRIVE_ROOT_PARENT_ID doivent être définis ensemble.');
  }

  const hasGoogleOAuthConfig = Boolean(parsed.GOOGLE_CLIENT_ID || parsed.GOOGLE_CLIENT_SECRET);
  if (hasGoogleOAuthConfig && (!parsed.GOOGLE_CLIENT_ID || !parsed.GOOGLE_CLIENT_SECRET)) {
    throw new Error('GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET doivent être définis ensemble.');
  }

  const emailVerificationEnabled = parsed.EMAIL_VERIFICATION_ENABLED === 'true';
  const hasSmtpCredentials = Boolean(parsed.SMTP_USER || parsed.SMTP_PASS);
  if (hasSmtpCredentials && (!parsed.SMTP_USER || !parsed.SMTP_PASS)) {
    throw new Error('SMTP_USER et SMTP_PASS doivent être définis ensemble.');
  }

  if (parsed.NODE_ENV === 'production') {
    if (isLocalFileDb) {
      throw new Error('Une base locale file:// ne peut pas être utilisée en production.');
    }
    if (!parsed.SESSION_SECRET || parsed.SESSION_SECRET.length < 32) {
      throw new Error('SESSION_SECRET doit contenir au moins 32 caractères en production.');
    }
    if (!parsed.BULLETIN_ENCRYPTION_KEY) {
      throw new Error('BULLETIN_ENCRYPTION_KEY est obligatoire en production.');
    }
    if (emailVerificationEnabled && (!parsed.SMTP_USER || !parsed.SMTP_PASS)) {
      throw new Error('SMTP_USER et SMTP_PASS sont obligatoires en production lorsque EMAIL_VERIFICATION_ENABLED=true.');
    }
    if (!parsed.APP_URL.startsWith('https://')) {
      throw new Error('APP_URL doit utiliser HTTPS en production.');
    }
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
  const databaseHost = parsedDatabaseUrl.hostname;
  const demoMode =
    parsed.NODE_ENV === 'development' &&
    (isLocalFileDb || ['localhost', '127.0.0.1', '::1', '[::1]'].includes(databaseHost));
  const effectivePort =
    parsed.NGINX_PORT !== undefined && parsed.PORT === parsed.NGINX_PORT
      ? (parsed.DEFAULT_APP_PORT ?? 3000)
      : parsed.PORT;

  return Object.freeze({
    nodeEnv: parsed.NODE_ENV,
    port: effectivePort,
    sessionSecret,
    bulletinKeyBase64,
    storageLocalDir: parsed.STORAGE_LOCAL_DIR,
    databaseUrl: rawDatabaseUrl,
    isLocalFileDb,
    appUrl: parsed.APP_URL.replace(/\/+$/, ''),
    emailVerificationEnabled,
    smtp: hasSmtpCredentials
      ? {
          host: parsed.SMTP_HOST ?? 'smtp.gmail.com',
          port: parsed.SMTP_PORT,
          secure: parsed.SMTP_PORT === 465,
          user: parsed.SMTP_USER!,
          pass: parsed.SMTP_PASS!,
          fromEmail: parsed.SMTP_FROM_EMAIL ?? `TeachMe <${parsed.SMTP_USER!}>`,
        }
      : null,
    googleOAuth: hasGoogleOAuthConfig
      ? {
          clientId: parsed.GOOGLE_CLIENT_ID!,
          clientSecret: parsed.GOOGLE_CLIENT_SECRET!,
        }
      : null,
    maxUploadBytes: parsed.MAX_UPLOAD_MB * 1024 * 1024,
    githubMedia: hasGitHubMediaConfig
      ? {
          owner: parsed.GITHUB_MEDIA_OWNER!,
          repo: parsed.GITHUB_MEDIA_REPO!,
          branch: parsed.GITHUB_MEDIA_BRANCH ?? 'main',
          token: parsed.GITHUB_MEDIA_TOKEN!,
        }
      : null,
    googleDrive: hasGoogleDriveConfig
      ? {
          clientEmail: parsed.GOOGLE_DRIVE_CLIENT_EMAIL!,
          privateKey: parsed.GOOGLE_DRIVE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
          rootParentId: parsed.GOOGLE_DRIVE_ROOT_PARENT_ID!,
        }
      : null,
    demoMode,
  });
}
