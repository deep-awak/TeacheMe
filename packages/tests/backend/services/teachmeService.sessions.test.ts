import assert from 'node:assert/strict';
import test from 'node:test';
import { CreateSessionSchema } from '@teachme/shared';
import { createTeachMeService } from '@/services/teachmeService.js';
import {
  createEmptyTeachMeDatabase,
  ensureDefaultSchoolClasses,
} from '@/models/jsonStore.js';
import type { DataStore, StoredUser, TeachMeDatabase } from '@/types/database.js';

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
    close: async () => { },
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
      delete: async () => { },
      exists: async () => false,
    },
    verificationPepper: 'test-verification-pepper',
    randomSource: () => 0,
  });

  return { service, store };
}

function sessionInput(classeId: string, start: number) {
  const alignedStart = Math.ceil(start / (30 * 60_000)) * 30 * 60_000;
  return CreateSessionSchema.parse({
    matiere: 'Mathématiques',
    theme: 'Révision des équations',
    classeIds: [classeId],
    dateHeure: new Date(alignedStart).toISOString(),
    dateFin: new Date(alignedStart + 60 * 60_000).toISOString(),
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

  const updated = (await service.listSessions('secondary')).items[0];
  assert.ok(updated);
  assert.equal(updated.statut, 'TIRAGE_EFFECTUE');
  assert.equal(updated.participantsVisible, true);
  assert.deepEqual(updated.selectionnesIds, ['secondary']);
  assert.equal(updated.inscritsDetails?.[0]?.identifiant, 'secondary');
  const hiddenFromOtherClass = (await service.listSessions('primary2')).items;
  assert.equal(hiddenFromOtherClass.length, 0);
  await assert.rejects(service.registerForSession('secondary', session.id), /inscriptions sont closes/);
});

test('overlapping sessions and unsafe capacity updates are rejected', async () => {
  const { service } = createTestService();
  const first = await service.createSession(
    'primary',
    sessionInput('cls-primaire-cm2', Date.now() + 2 * 60 * 60_000),
  );
  await service.registerForSession('primary2', first.id);

  await assert.rejects(
    service.createSession('primary', sessionInput('cls-primaire-cm2', Date.parse(first.dateHeure) + 30 * 60_000)),
    /chevauche/,
  );
  const updated = await service.updateSession('primary', first.id, CreateSessionSchema.parse({
    matiere: 'Mathématiques',
    theme: 'Révision modifiée',
    classeIds: ['cls-primaire-cm2'],
    dateHeure: first.dateHeure,
    dateFin: first.dateFin,
    nbPlaces: 6,
  }));
  assert.equal(updated.theme, 'Révision modifiée');
  assert.equal(updated.nbPlaces, 6);

  await service.deleteSession('primary', first.id);
  await assert.rejects(service.registerForSession('primary2', first.id), /introuvable/i);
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
  const started = (await service.listSessions('secondary')).items[0];
  assert.equal(started?.statut, 'EN_COURS');

  await store.update((db) => {
    const stored = db.sessions.find((candidate) => candidate.id === session.id);
    assert.ok(stored);
    stored.dateFin = new Date(Date.now() - 1).toISOString();
  });
  assert.deepEqual(await service.processScheduledSessions(), [session.id]);
  const finished = (await service.listSessions('secondary')).items[0];
  assert.equal(finished?.statut, 'TERMINEE');
});
