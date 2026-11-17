import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import dotenv from 'dotenv';
import { z } from 'zod';
import { compose } from './server/compose.js';

dotenv.config();

const AdminInputSchema = z.object({
  identifiant: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/),
  emailFoyer: z.string().trim().toLowerCase().email().max(254),
  nomComplet: z.string().trim().min(2).max(80),
  password: z.string().min(12).max(128),
});

function readSecret(prompt: string): Promise<string> {
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (error?: Error) => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: Buffer) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          finish(new Error('Saisie annulée.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
            stdout.write('\b \b');
          }
          continue;
        }
        if (character >= ' ') {
          value += character;
          stdout.write('*');
        }
      }
    };
    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error('Cette commande doit être lancée dans un terminal interactif.');
  }

  const bootstrapEnv = { ...process.env };
  for (const name of [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_SECURE',
    'SMTP_USER',
    'SMTP_PASSWORD',
    'SMTP_FROM',
  ]) {
    delete bootstrapEnv[name];
  }
  const app = await compose(bootstrapEnv);
  const prompt = createInterface({ input: stdin, output: stdout });

  try {
    const identity = {
      identifiant: await prompt.question('Identifiant du superadmin : '),
      emailFoyer: await prompt.question('Email du superadmin : '),
      nomComplet: await prompt.question('Nom complet : '),
    };
    prompt.close();

    const password = await readSecret('Mot de passe (12 caractères minimum, saisie masquée) : ');
    const confirmation = await readSecret('Confirme le mot de passe : ');
    if (password !== confirmation) throw new Error('Les mots de passe ne correspondent pas.');

    const input = AdminInputSchema.parse({ ...identity, password });
    const user = await app.service.bootstrapSuperadmin(input);
    stdout.write(`Superadmin ${user.identifiant} créé et activé localement.\n`);
  } finally {
    prompt.close();
    await app.store.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Erreur inconnue.';
  process.stderr.write(`Création du superadmin impossible : ${message}\n`);
  process.exitCode = 1;
});
