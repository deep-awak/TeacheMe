import assert from 'node:assert/strict';
import test from 'node:test';
import { seedDemoUsers } from '../../../../apps/backend/seed/seedDemoUsers.js';
import { seedDemoElections } from '../../../../apps/backend/seed/seedDemoElections.js';
import { seedDemoCurriculum } from '../../../../apps/backend/seed/seedDemoCurriculum.js';
import { seedDemoContent } from '../../../../apps/backend/seed/seedDemoContent.js';
import { createEmptyTeachMeDatabase } from '../../../../apps/backend/src/models/jsonStore.js';

test('seeds a completed delegate election with a winner for every class', () => {
  const database = createEmptyTeachMeDatabase();
  const now = new Date('2026-11-18T00:00:00.000Z');
  const nowIso = now.toISOString();
  const { createdStudents } = seedDemoUsers(database, now, nowIso, 'admin-hash', 'student-hash');

  seedDemoElections(database, now);

  assert.ok(createdStudents > 0);
  assert.equal(database.classes.length, 12);
  for (const schoolClass of database.classes) {
    const group = database.classGroups.find((candidate) =>
      candidate.classeId === schoolClass.id && candidate.delegateId,
    );
    assert.ok(group, `expected a seeded delegate group for ${schoolClass.nom}`);
    const election = database.delegateElections.find((candidate) => candidate.id === group.electionId);
    assert.ok(election, `expected an election for ${schoolClass.nom}`);
    assert.equal(election.status, 'CLOTUREE');
    assert.equal(election.winnerId, group.delegateId);
    assert.ok(election.winnerId && election.candidateIds.includes(election.winnerId));
    assert.equal(Object.values(election.voteCounts).reduce((sum, votes) => sum + votes, 0), 1);
    assert.ok(database.profileBadges.some((badge) => badge.userId === election.winnerId && badge.code === `delegate-${election.id}`));
  }

  const electionCount = database.delegateElections.length;
  seedDemoElections(database, now);
  assert.equal(database.delegateElections.length, electionCount);
});

test('seeds each class with an idempotent, clearly marked sample for every resource type', () => {
  const database = createEmptyTeachMeDatabase();
  const now = new Date('2026-11-18T00:00:00.000Z');
  const { admin } = seedDemoUsers(database, now, now.toISOString(), 'admin-hash', 'student-hash');

  const created = seedDemoCurriculum(database, admin, now);
  assert.equal(created, database.classes.length * 4);
  for (const schoolClass of database.classes) {
    const resources = database.courses.filter((course) => course.classeId === schoolClass.id);
    assert.deepEqual(
      new Set(resources.map((course) => course.typeRessource)),
      new Set(['LECON', 'EXERCICE', 'EXAMEN', 'CONCOURS']),
    );
    assert.ok(resources.every((course) => course.description.includes('fict')));
    assert.ok(resources.every((course) => course.anneeScolaire === '2026-2027'));
  }
  assert.equal(seedDemoCurriculum(database, admin, now), 0);
});

test('seeds class-specific announcements even when their demo session already exists', () => {
  const database = createEmptyTeachMeDatabase();
  const now = new Date('2026-11-18T00:00:00.000Z');
  const nowIso = now.toISOString();
  const { admin } = seedDemoUsers(database, now, nowIso, 'admin-hash', 'student-hash');
  const schoolClass = database.classes[0];
  assert.ok(schoolClass);
  database.sessions.push({
    id: `demo-session-${schoolClass.id}`,
    animateurId: admin.id,
    classeId: schoolClass.id,
    classeIds: [schoolClass.id],
    matiere: 'Mathématiques',
    theme: 'Session existante',
    dateHeure: nowIso,
    dateFin: nowIso,
    dureeMinutes: 60,
    nbPlaces: 10,
    statut: 'OUVERTE',
    inscritsIds: [],
    selectionnesIds: [],
    createdAt: nowIso,
  });

  seedDemoContent(database, admin, [schoolClass], now, nowIso);
  assert.ok(database.globalPublications.some((publication) =>
    publication.id === `demo-publication-class-${schoolClass.id}` && publication.classeId === schoolClass.id,
  ));
});
