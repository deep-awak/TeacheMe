import assert from 'node:assert/strict';
import test from 'node:test';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../../apps/backend/src/lib/errors.js';
import { createTestService } from './community-test-support.js';

const createAssessmentInput = (startsAt: Date, endsAt: Date) => ({
  classeId: 'cls-college-3e',
  titre: 'Évaluation de calcul',
  matiere: 'Mathématiques',
  consigne: 'Répondez à toutes les questions avant la clôture.',
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
  questions: [
    { enonce: 'Combien font 2 + 2 ?', options: ['3', '4'], correctIndex: 1 },
    { enonce: 'Combien font 3 × 3 ?', options: ['6', '9'], correctIndex: 1 },
  ],
});

test('scheduled assessments are class-scoped, hide answers, and allow one scored attempt', async () => {
  const { service, store } = createTestService();
  await store.update((db) => {
    db.users.push({
      id: 'student-cm2',
      identifiant: 'student-cm2',
      emailFoyer: 'student-cm2@example.test',
      nomComplet: 'Élève CM2',
      passwordHash: 'hash',
      role: 'ETUDIANT_EXTERNE',
      statut: 'VALIDE',
      classeId: 'cls-primaire-cm2',
      bio: '',
      createdAt: new Date().toISOString(),
    });
  });

  const now = new Date();
  const { id } = await service.createAssessment(
    'admin',
    createAssessmentInput(new Date(now.getTime() - 60_000), new Date(now.getTime() + 60_000)),
  );
  const studentAssessments = await service.listClassAssessments('student-one');
  const exam = studentAssessments.find((assessment) => assessment.id === id);
  assert.ok(exam);
  assert.equal(exam.questions.length, 2);
  assert.equal('correctIndex' in exam.questions[0]!, false);
  assert.equal((await service.listClassAssessments('student-cm2')).some((assessment) => assessment.id === id), false);

  await assert.rejects(service.submitAssessment('student-cm2', id, [1, 1]), NotFoundError);
  const result = await service.submitAssessment('student-one', id, [1, 0]);
  assert.deepEqual(result.myAttempt && { score: result.myAttempt.score, total: result.myAttempt.total }, { score: 1, total: 2 });
  assert.equal(result.questions.length, 0);
  await assert.rejects(service.submitAssessment('student-one', id, [1, 1]), ConflictError);
});

test('only the superadmin can create assessments and students cannot submit outside the schedule', async () => {
  const { service } = createTestService();
  await assert.rejects(
    service.createAssessment('student-one', createAssessmentInput(new Date(), new Date(Date.now() + 60_000))),
    ForbiddenError,
  );
  const { id } = await service.createAssessment(
    'admin',
    createAssessmentInput(new Date(Date.now() - 120_000), new Date(Date.now() - 60_000)),
  );
  await assert.rejects(service.submitAssessment('student-one', id, [1, 1]), ValidationError);
});
