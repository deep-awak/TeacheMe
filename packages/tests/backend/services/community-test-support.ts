import { createTeachMeService } from '../../../../apps/backend/server/services/teachmeService.js';
import type { PublicMediaStorage } from '../../../../apps/backend/server/storage/githubMediaStorage.js';
import { createEmptyTeachMeDatabase, type DataStore, type StoredUser, type TeachMeDatabase } from '../../../../apps/backend/server/store/jsonStore.js';

export function createTestService(demoMode = false, publicMediaStorage?: PublicMediaStorage) {
  let database = createEmptyTeachMeDatabase();
  const addUser = (id: string, role: StoredUser['role'], classeId: string | null): void => {
    database.users.push({
      id,
      identifiant: id,
      emailFoyer: `${id}@example.test`,
      nomComplet: `Utilisateur ${id}`,
      passwordHash: 'hash',
      role,
      statut: 'VALIDE',
      classeId,
      bio: '',
      createdAt: new Date().toISOString(),
    });
  };
  addUser('admin', 'SUPERADMIN', null);
  addUser('student-one', 'ETUDIANT_EXTERNE', 'cls-college-3e');
  addUser('student-two', 'ETUDIANT_EXTERNE', 'cls-college-3e');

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
      decrypt: (payload) => payload,
    },
    fileStorage: {
      put: async () => 'file',
      getBuffer: async () => Buffer.alloc(0),
      delete: async () => {},
      exists: async () => false,
    },
    verificationPepper: 'test-verification-pepper',
    publicMediaStorage,
    demoMode,
  });
  return { service, store };
}

