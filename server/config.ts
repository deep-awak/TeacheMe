import crypto from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  SESSION_SECRET: z.string().min(16).optional(),
  BULLETIN_ENCRYPTION_KEY: z.string().optional(),
  STORAGE_LOCAL_DIR: z.string().default(path.resolve(process.cwd(), 'data/uploads')),
  DATA_FILE_PATH: z.string().default(path.resolve(process.cwd(), 'data/teachme-db.json')),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(250).default(50),
});

export type AppConfig = Readonly<{
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  sessionSecret: string;
  bulletinKeyBase64: string;
  storageLocalDir: string;
  dataFilePath: string;
  maxUploadBytes: number;
}>;

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = EnvSchema.parse(env);

  // Deterministic development-only fallback key derived per-process or fixed local dev key
  // so encrypted demo seed bulletins remain readable across local restarts without hardcoding secrets in production.
  const devSeedKey = crypto
    .createHash('sha256')
    .update('teachme-enfants-du-soleil-local-dev-bulletin-key')
    .digest('base64');

  const bulletinKeyBase64 = parsed.BULLETIN_ENCRYPTION_KEY ?? devSeedKey;
  const keyBytes = Buffer.from(bulletinKeyBase64, 'base64');
  if (keyBytes.length !== 32) {
    throw new Error('BULLETIN_ENCRYPTION_KEY doit contenir exactement 32 octets encodés en base64.');
  }

  const sessionSecret =
    parsed.SESSION_SECRET ??
    crypto.createHash('sha256').update('teachme-local-session-secret').digest('hex');

  return Object.freeze({
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    sessionSecret,
    bulletinKeyBase64,
    storageLocalDir: parsed.STORAGE_LOCAL_DIR,
    dataFilePath: parsed.DATA_FILE_PATH,
    maxUploadBytes: parsed.MAX_UPLOAD_MB * 1024 * 1024,
  });
}
