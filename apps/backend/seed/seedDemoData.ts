import dotenv from 'dotenv';
import { loadConfig } from '@/lib/config.js';
import { createAesGcmEncryption, createPasswordHasher } from '@/lib/security/crypto.js';
import { createLocalFileStorage } from '@/lib/storage/fileStorage.js';
import { createLocalFileDataStore, resolveLocalDatabasePath } from '@/models/localFileStore.js';
import { createPrismaDataStore } from '@/models/prismaStore.js';
import { runDemoDatabaseSeed } from './localDemoSeed.js';

dotenv.config({ quiet: true });

function assertLocalDatabase(databaseUrl: string, nodeEnv: string): void {
  const { hostname, protocol } = new URL(databaseUrl);
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
  const isLocal = protocol === 'file:' || localHosts.has(hostname);
  if (
    nodeEnv === 'production' ||
    !['file:', 'postgres:', 'postgresql:'].includes(protocol) ||
    (!isLocal && (nodeEnv !== 'development' || process.env.ALLOW_REMOTE_DEMO_SEED !== 'true'))
  ) {
    throw new Error('Le seed distant exige ALLOW_REMOTE_DEMO_SEED=true et NODE_ENV=development ; il est interdit en production.');
  }
  if (!isLocal && (!process.env.DEMO_ADMIN_PASSWORD || process.env.DEMO_ADMIN_PASSWORD.length < 20)) {
    throw new Error('Pour un seed distant, définissez DEMO_ADMIN_PASSWORD avec au moins 20 caractères.');
  }
}

async function seedDemoData(): Promise<void> {
  const config = loadConfig(process.env);
  assertLocalDatabase(config.databaseUrl, config.nodeEnv);
  const store = config.isLocalFileDb
    ? await createLocalFileDataStore({ filePath: resolveLocalDatabasePath(config.databaseUrl) })
    : await createPrismaDataStore({ databaseUrl: config.databaseUrl });
  const hasher = createPasswordHasher();
  const encryption = createAesGcmEncryption(config.bulletinKeyBase64);
  const fileStorage = createLocalFileStorage(config.storageLocalDir);

  try {
    const result = await runDemoDatabaseSeed({ store, hasher, encryption, fileStorage });
    console.info(
      `Données de démonstration prêtes : ${result.createdStudents} élève(s) ajouté(s), ` +
        `${result.totalDemoStudents} comptes élèves au total, ${result.totalCourses} cours, ` +
        `${result.totalResources} ressources bibliothèque, ${result.totalSessions} sessions, ` +
        `${result.totalPublications} publications et ${result.curriculumResources} ressources de programme.`,
    );
    console.info(`Salle Live immédiate : demo.admin + ${result.liveTestParticipants.join(', ')}.`);
    console.info('Identifiants de test : demo.admin / TeachMe_Admin!2026 | mahery.raza / Mahery123456789 | demo.terminale / TeachMe_Eleve!2026');
  } finally {
    await store.close();
  }
}

void seedDemoData().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Échec du seed de démonstration : ${message}`);
  process.exitCode = 1;
});
