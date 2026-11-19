import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminOnlyDatabase } from '@/models/demoDataCleanup.js';
import { createEmptyTeachMeDatabase } from '@/models/jsonStore.js';
import type { StoredUser } from '@/types/database.js';

function createAdmin(): StoredUser {
  return {
    id: 'admin-id',
    identifiant: 'demo.admin',
    emailFoyer: 'admin@example.test',
    nomComplet: 'Superadmin',
    passwordHash: 'hash',
    role: 'SUPERADMIN',
    statut: 'VALIDE',
    classeId: null,
    bio: '',
    createdAt: new Date().toISOString(),
  };
}

test('keeps only the selected superadmin and class reference data', () => {
  const database = createEmptyTeachMeDatabase();
  const admin = createAdmin();
  database.users.push(admin);
  database.users.push({ ...admin, id: 'student', identifiant: 'demo.student', role: 'ETUDIANT_EXTERNE' });
  database.sessions.push({} as never);
  database.profileBadges.push({} as never);
  const classes = structuredClone(database.classes);

  const cleaned = createAdminOnlyDatabase(database, 'demo.admin');

  assert.deepEqual(cleaned.users, [admin]);
  assert.deepEqual(cleaned.classes, classes);
  assert.equal(cleaned.sessions.length, 0);
  assert.equal(cleaned.profileBadges.length, 0);
  assert.equal(cleaned.courses.length, 0);
  assert.equal(cleaned.globalPublications.length, 0);
});

test('refuses to clean when the requested superadmin is missing or ambiguous', () => {
  const database = createEmptyTeachMeDatabase();
  assert.throws(() => createAdminOnlyDatabase(database, 'demo.admin'));

  const admin = createAdmin();
  database.users.push(admin, { ...admin, id: 'second-admin' });
  assert.throws(() => createAdminOnlyDatabase(database, 'demo.admin'));
});
