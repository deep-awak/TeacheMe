import { Prisma, PrismaClient } from '@prisma/client';
import {
  createEmptyTeachMeDatabase,
  normalizeTeachMeDatabase,
} from '@/models/jsonStore.js';
import type { DataStore, PrismaDataStoreDependencies, TeachMeDatabase } from '@/types/database.js';

export async function createPrismaDataStore(deps: PrismaDataStoreDependencies): Promise<DataStore> {
  const { databaseUrl } = deps;
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

  await prisma.$connect();

  const normalizeData = (db: TeachMeDatabase): TeachMeDatabase => normalizeTeachMeDatabase(db);

  const toPrismaUserData = (user: TeachMeDatabase['users'][number]) => {
    const emailVerifiedAt =
      user.emailVerifiedAt === undefined || user.emailVerifiedAt === null
        ? null
        : new Date(user.emailVerifiedAt);
    return {
      appId: user.id,
      username: user.identifiant.trim().toLowerCase(),
      email: user.emailFoyer,
      password: user.passwordHash,
      fullName: user.nomComplet,
      accountStatus: user.statut,
      emailVerifiedAt,
      emailVerificationTokenHash: user.emailVerificationTokenHash ?? null,
      emailVerificationExpiresAt: user.emailVerificationExpiresAt
        ? new Date(user.emailVerificationExpiresAt)
        : null,
      requiresPasswordSetup: user.requiresPasswordSetup ?? false,
      role: user.role === 'SUPERADMIN' ? 'ADMIN' as const : 'USER' as const,
      isActive: user.statut === 'VALIDE' &&
        (emailVerifiedAt !== null || user.requiresEmailVerification === false),
      driveRootFolderId: user.driveRootFolderId ?? null,
      createdAt: new Date(user.createdAt),
    };
  };

  const syncUsers = async (
    tx: Prisma.TransactionClient,
    db: TeachMeDatabase,
    previousUsers?: TeachMeDatabase['users'],
  ): Promise<void> => {
    const previousById = previousUsers
      ? new Map(previousUsers.map((user) => [user.id, user]))
      : null;
    const newUsers = previousById
      ? db.users.filter((user) => !previousById.has(user.id))
      : [];

    if (newUsers.length > 0) {
      await tx.user.createMany({
        data: newUsers.map(toPrismaUserData),
        skipDuplicates: true,
      });
    }

    for (const user of db.users) {
      const previous = previousById?.get(user.id);
      if (previousById && (!previous || JSON.stringify(previous) === JSON.stringify(user))) {
        continue;
      }
      const data = toPrismaUserData(user);
      await tx.user.upsert({
        where: { appId: user.id },
        create: data,
        update: data,
      });
    }
  };

  const persist = async (db: TeachMeDatabase): Promise<void> => {
    await prisma.$transaction(async (tx) => {
      await tx.teachMeState.upsert({
        where: { id: 1 },
        create: { id: 1, payload: JSON.parse(JSON.stringify(db)) },
        update: { payload: JSON.parse(JSON.stringify(db)) },
      });
      await syncUsers(tx, db);
    }, { maxWait: 10_000, timeout: 60_000 });
  };

  const READ_CACHE_TTL_MS = 15_000;

  const readPersisted = async (): Promise<TeachMeDatabase | null> => {
    const row = await prisma.teachMeState.findUnique({ where: { id: 1 } });
    return row ? normalizeData(row.payload as unknown as TeachMeDatabase) : null;
  };

  let cachedDatabase: TeachMeDatabase | null = await readPersisted();
  if (!cachedDatabase) {
    const initial = normalizeData(createEmptyTeachMeDatabase());
    await persist(initial);
    cachedDatabase = initial;
  }
  let cacheExpiresAt = Date.now() + READ_CACHE_TTL_MS;
  let inflightRead: Promise<TeachMeDatabase> | null = null;

  let writeQueue: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<TeachMeDatabase> => {
    await writeQueue;
    if (cachedDatabase && Date.now() < cacheExpiresAt) {
      return structuredClone(cachedDatabase);
    }
    if (!inflightRead) {
      inflightRead = readPersisted()
        .then((current) => {
          if (!current) {
            throw new Error('L’état TeachMe est introuvable dans PostgreSQL.');
          }
          cachedDatabase = current;
          cacheExpiresAt = Date.now() + READ_CACHE_TTL_MS;
          return current;
        })
        .finally(() => {
          inflightRead = null;
        });
    }
    return structuredClone(await inflightRead);
  };

  const update = async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
    const task = writeQueue.then(async () => {
      let committedState: TeachMeDatabase | null = null;
      try {
        const result = await prisma.$transaction(async (tx) => {
          const stateId = 1;
          const rows = await tx.$queryRaw<Array<{ payload: Prisma.JsonValue }>>`
            SELECT payload FROM teachme_state WHERE id = ${stateId} FOR UPDATE
          `;
          const row = rows[0];
          if (!row) {
            throw new Error('L’état TeachMe est introuvable dans PostgreSQL.');
          }

          const current = normalizeData(structuredClone(row.payload) as unknown as TeachMeDatabase);
          const next = structuredClone(current);
          const txResult = await mutator(next);
          const normalized = normalizeData(next);
          await tx.teachMeState.update({
            where: { id: 1 },
            data: { payload: JSON.parse(JSON.stringify(normalized)) },
          });
          await syncUsers(tx, normalized, current.users);
          committedState = normalized;
          return txResult;
        }, { maxWait: 10_000, timeout: 20_000 });
        if (committedState) {
          cachedDatabase = committedState;
          cacheExpiresAt = Date.now() + READ_CACHE_TTL_MS;
        }
        return result;
      } catch (error) {
        cachedDatabase = null;
        cacheExpiresAt = 0;
        throw error;
      }
    });
    writeQueue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  };

  return {
    read,
    update,
    close: () => prisma.$disconnect(),
  };
}
