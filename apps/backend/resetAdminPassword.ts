import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import dotenv from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';
import { createPasswordHasher } from '@/lib/security/crypto.js';
import { readSecret } from '@/lib/security/terminalSecret.js';
import type { TeachMeDatabase } from '@/types/database.js';

dotenv.config({ quiet: true });

async function resetAdminPassword(): Promise<void> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error('Cette commande doit être lancée dans un terminal interactif.');
  }
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL est obligatoire.');

  const prompt = createInterface({ input: stdin, output: stdout });
  let identifiant: string;
  try {
    identifiant = (await prompt.question('Identifiant du superadmin [superadmin] : ')).trim() || 'superadmin';
  } finally {
    prompt.close();
  }

  const password = await readSecret('Nouveau mot de passe (12 caractères minimum, saisie masquée) : ');
  const confirmation = await readSecret('Confirme le mot de passe : ');
  if (password !== confirmation) throw new Error('Les mots de passe ne correspondent pas.');
  if (password.length < 12 || password.length > 128) {
    throw new Error('Le mot de passe doit contenir entre 12 et 128 caractères.');
  }
  const passwordHash = await createPasswordHasher().hash(password);
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

  try {
    await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ payload: Prisma.JsonValue }>>`
        SELECT payload FROM teachme_state WHERE id = 1 FOR UPDATE
      `;
      if (!rows[0]) throw new Error('Aucun état TeachMe trouvé.');

      const database = JSON.parse(JSON.stringify(rows[0].payload)) as TeachMeDatabase;
      database.users ??= [];

      let admins = database.users.filter(
        (user) => user.identifiant.toLowerCase() === identifiant.toLowerCase() && user.role === 'SUPERADMIN',
      );

      if (admins.length === 0) {
        const sqlAdmin = await tx.user.findFirst({
          where: {
            username: identifiant,
            role: 'ADMIN',
          },
        });
        if (!sqlAdmin) throw new Error(`Le superadmin « ${identifiant} » est introuvable.`);

        const now = new Date().toISOString();
        const repairedAdmin: TeachMeDatabase['users'][number] = {
          id: sqlAdmin.appId ?? `usr-${sqlAdmin.username}`,
          identifiant: sqlAdmin.username,
          emailFoyer: sqlAdmin.email ?? `${sqlAdmin.username}@teachme.local`,
          nomComplet: sqlAdmin.fullName ?? 'Superadministrateur TeachMe',
          passwordHash,
          role: 'SUPERADMIN',
          statut: 'VALIDE',
          classeId: null,
          bio: '',
          createdAt: sqlAdmin.createdAt.toISOString(),
          emailVerifiedAt: sqlAdmin.emailVerifiedAt?.toISOString() ?? now,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        database.users.push(repairedAdmin);
        admins = [repairedAdmin];
      }

      if (admins.length !== 1) throw new Error('Le superadmin demandé est introuvable ou ambigu.');
      const admin = admins[0]!;
      admin.passwordHash = passwordHash;
      await tx.teachMeState.update({
        where: { id: 1 },
        data: { payload: JSON.parse(JSON.stringify(database)) },
      });
      await tx.user.update({ where: { appId: admin.id }, data: { password: passwordHash } });
    }, { maxWait: 10_000, timeout: 60_000 });
  } finally {
    await prisma.$disconnect();
  }

  stdout.write(`Mot de passe réinitialisé pour ${identifiant}.\n`);
}

void resetAdminPassword().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Erreur inconnue.';
  process.stderr.write(`Réinitialisation impossible : ${message}\n`);
  process.exitCode = 1;
});
