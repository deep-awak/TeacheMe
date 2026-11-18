import dotenv from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';
import { createAdminOnlyDatabase } from './server/store/demoDataCleanup.js';
import type { TeachMeDatabase } from './server/store/models.js';

dotenv.config({ quiet: true });

const confirmation = '--confirm=DELETE_DEMO_DATA_KEEP_SUPERADMIN';
const keepArgument = process.argv.find((argument) => argument.startsWith('--keep='));
const keepIdentifiant = keepArgument?.slice('--keep='.length);

function assertSafeTarget(): void {
  if (!process.argv.includes(confirmation) || keepIdentifiant !== 'demo.admin') {
    throw new Error(`Confirmez l’opération avec ${confirmation} --keep=demo.admin.`);
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL est obligatoire.');
  const hostname = new URL(databaseUrl).hostname;
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname)) {
    throw new Error('Cette commande est réservée à la base Aiven en ligne.');
  }
}

async function cleanDemoData(): Promise<void> {
  assertSafeTarget();
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

  try {
    await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ payload: Prisma.JsonValue }>>`
        SELECT payload FROM teachme_state WHERE id = 1 FOR UPDATE
      `;
      if (!rows[0]) throw new Error('Aucun état TeachMe trouvé; rien n’a été supprimé.');

      const database = JSON.parse(JSON.stringify(rows[0].payload)) as TeachMeDatabase;
      const cleanDatabase = createAdminOnlyDatabase(database, keepIdentifiant!);
      const admin = cleanDatabase.users[0]!;
      const adminRow = await tx.user.findUnique({ where: { appId: admin.id } });
      if (!adminRow) throw new Error('Le superadmin est absent de la table users; opération annulée.');

      await tx.teachMeState.update({
        where: { id: 1 },
        data: { payload: JSON.parse(JSON.stringify(cleanDatabase)) },
      });
      await tx.user.deleteMany({
        where: { OR: [{ appId: null }, { appId: { not: admin.id } }] },
      });
    }, { maxWait: 10_000, timeout: 60_000 });
  } finally {
    await prisma.$disconnect();
  }

  console.info('Données de démonstration supprimées; demo.admin et les classes sont conservés.');
}

void cleanDemoData().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Erreur inconnue.';
  console.error(`Nettoyage impossible : ${message}`);
  process.exitCode = 1;
});
