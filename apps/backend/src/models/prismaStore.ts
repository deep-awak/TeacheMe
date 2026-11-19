import { Prisma, PrismaClient } from '@prisma/client';
import {
  createEmptyTeachMeDatabase,
  ensureDefaultSchoolClasses,
  ensureClassGroups,
  ensureDefaultLibraryFolders,
} from '@/models/jsonStore.js';
import type { DataStore, PrismaDataStoreDependencies, TeachMeDatabase } from '@/types/database.js';

export async function createPrismaDataStore(deps: PrismaDataStoreDependencies): Promise<DataStore> {
  const { databaseUrl } = deps;
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

  await prisma.$connect();

  const normalizeData = (db: TeachMeDatabase): TeachMeDatabase => {
    db.classes ??= [];
    db.courses ??= [];
    db.resources ??= [];
    db.libraryFolders ??= [];
    db.eventProposals ??= [];
    db.profileBadges ??= [];
    db.assessments ??= [];
    ensureDefaultSchoolClasses(db);
    ensureClassGroups(db);
    for (const resource of db.resources) resource.folderId ??= null;
    for (const publication of db.globalPublications) publication.eventParticipantIds ??= [];
    ensureDefaultLibraryFolders(db);
    for (const course of db.courses) {
      course.isPublic ??= false;
    }
    for (const user of db.users) {
      user.emailVerifiedAt ??= null;
      user.emailVerificationTokenHash ??= null;
      user.emailVerificationExpiresAt ??= null;
      user.requiresPasswordSetup ??= false;
      user.requiresEmailVerification ??= !user.emailVerifiedAt;
      user.emailFoyer = user.emailFoyer.trim().toLowerCase();
    }

    return db;
  };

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

  const readPersisted = async (): Promise<TeachMeDatabase | null> => {
    const row = await prisma.teachMeState.findUnique({ where: { id: 1 } });
    return row ? normalizeData(JSON.parse(JSON.stringify(row.payload)) as TeachMeDatabase) : null;
  };

  const database = await readPersisted();
  if (!database) {
    await persist(normalizeData(createEmptyTeachMeDatabase()));
  }

  let writeQueue: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<TeachMeDatabase> => {
    await writeQueue;
    const current = await readPersisted();
    if (!current) {
      throw new Error('L’état TeachMe est introuvable dans PostgreSQL.');
    }
    return current;
  };

  const update = async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
    const task = writeQueue.then(async () => {
      return prisma.$transaction(async (tx) => {
        const stateId = 1;
        const rows = await tx.$queryRaw<Array<{ payload: Prisma.JsonValue }>>`
          SELECT payload FROM teachme_state WHERE id = ${stateId} FOR UPDATE
        `;
        const row = rows[0];
        if (!row) {
          throw new Error('L’état TeachMe est introuvable dans PostgreSQL.');
        }

        const current = normalizeData(JSON.parse(JSON.stringify(row.payload)) as TeachMeDatabase);
        const next = JSON.parse(JSON.stringify(current)) as TeachMeDatabase;
        const result = await mutator(next);
        const normalized = normalizeData(next);
        await tx.teachMeState.update({
          where: { id: 1 },
          data: { payload: JSON.parse(JSON.stringify(normalized)) },
        });
        await syncUsers(tx, normalized, current.users);
        return result;
      }, { maxWait: 10_000, timeout: 60_000 });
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
