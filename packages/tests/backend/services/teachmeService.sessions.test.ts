import assert from 'node:assert/strict';
import test from 'node:test';
import { CreateSessionSchema } from '@teachme/shared';
import { createTeachMeService } from '../../../../apps/backend/server/services/teachmeService.js';
import {
  createEmptyTeachMeDatabase,
  ensureDefaultSchoolClasses,
  type DataStore,
  type StoredUser,
  type TeachMeDatabase,
} from '../../../../apps/backend/server/store/jsonStore.js';

function createTestService() {
  let database = createEmptyTeachMeDatabase();
  ensureDefaultSchoolClasses(database);

  const addUser = (id: string, classeId: string): void => {
    const user: StoredUser = {
      id,
      identifiant: id,
      emailFoyer: `${id}@example.test`,
      nomComplet: `Élève ${id}`,
      passwordHash: 'hash',
      role: 'ETUDIANT_EXTERNE',
      statut: 'VALIDE',
      classeId,
      bio: '',
      createdAt: new Date().toISOString(),
    };
    database.users.push(user);
  };
  addUser('primary', 'cls-primaire-cm2');
  addUser('primary2', 'cls-primaire-cm2');
  addUser('secondary', 'cls-college-3e');

  const store: DataStore = {
    read: async () => structuredClone(database),
    update: async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
      const next = structuredClone(database);
      const result = await mutator(next);
      database = next;
      return result;
    },
    close: async () => {},
  };
  const service = createTeachMeService({
    store,
    hasher: { hash: async () => 'hash', verify: async () => true },
    encryption: {
      encrypt: () => ({ payload: 'encrypted', fingerprint: 'fingerprint' }),
      decrypt: () => '',
    },
    fileStorage: {
      put: async () => 'file',
      getBuffer: async () => Buffer.alloc(0),
      delete: async () => {},
      exists: async () => false,
    },
    verificationPepper: 'test-verification-pepper',
    randomSource: () => 0,
  });

  return { service, store };
}

function sessionInput(classeId: string, start: number) {
  return CreateSessionSchema.parse({
    matiere: 'Mathématiques',
    theme: 'Révision des équations',
    classeIds: [classeId],
    dateHeure: new Date(start).toISOString(),
    dateFin: new Date(start + 60 * 60_000).toISOString(),
    nbPlaces: 5,
  });
}

test('session registration is restricted to target classes and hides participant identities before cutoff', async () => {
  const { service } = createTestService();
  const session = await service.createSession(
    'primary',
    sessionInput('cls-college-3e', Date.now() + 60 * 60_000),
  );

  await assert.rejects(service.registerForSession('primary2', session.id), /classes ciblées/);
  const registration = await service.registerForSession('secondary', session.id);
  assert.equal(registration.inscritsCount, 1);
  assert.equal(registration.isInscrit, true);
  assert.equal(registration.participantsVisible, false);
  assert.deepEqual(registration.inscritsDetails, []);
  assert.deepEqual(registration.inscritsIds, []);
});

test('registration closes and selected participants become visible five minutes before start', async () => {
  const { service, store } = createTestService();
  const session = await service.createSession(
    'primary',
    sessionInput('cls-college-3e', Date.now() + 60 * 60_000),
  );
  await service.registerForSession('secondary', session.id);

  await store.update((db) => {
    const stored = db.sessions.find((candidate) => candidate.id === session.id);
    assert.ok(stored);
    stored.dateHeure = new Date(Date.now() + 4 * 60_000).toISOString();
    stored.dateFin = new Date(Date.now() + 64 * 60_000).toISOString();
  });

  const [updated] = await service.listSessions('secondary');
  assert.ok(updated);
  assert.equal(updated.statut, 'TIRAGE_EFFECTUE');
  assert.equal(updated.participantsVisible, true);
  assert.deepEqual(updated.selectionnesIds, ['secondary']);
  assert.equal(updated.inscritsDetails?.[0]?.identifiant, 'secondary');
  const [hiddenFromOtherClass] = await service.listSessions('primary2');
  assert.equal(hiddenFromOtherClass?.participantsVisible, false);
  assert.deepEqual(hiddenFromOtherClass?.inscritsDetails, []);
  await assert.rejects(service.registerForSession('secondary', session.id), /inscriptions sont closes/);
});

test('scheduled sessions start and finish automatically', async () => {
  const { service, store } = createTestService();
  const session = await service.createSession(
    'primary',
    sessionInput('cls-college-3e', Date.now() + 60 * 60_000),
  );
  await service.registerForSession('secondary', session.id);

  await store.update((db) => {
    const stored = db.sessions.find((candidate) => candidate.id === session.id);
    assert.ok(stored);
    stored.dateHeure = new Date(Date.now() - 60_000).toISOString();
    stored.dateFin = new Date(Date.now() + 60_000).toISOString();
  });
  await service.processScheduledSessions();
  const [started] = await service.listSessions('secondary');
  assert.equal(started?.statut, 'EN_COURS');

  await store.update((db) => {
    const stored = db.sessions.find((candidate) => candidate.id === session.id);
    assert.ok(stored);
    stored.dateFin = new Date(Date.now() - 1).toISOString();
  });
  assert.deepEqual(await service.processScheduledSessions(), [session.id]);
  const [finished] = await service.listSessions('secondary');
  assert.equal(finished?.statut, 'TERMINEE');
});
