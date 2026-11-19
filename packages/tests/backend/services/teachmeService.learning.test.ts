import assert from 'node:assert/strict';
import test from 'node:test';
import { CreateAdminPublicationSchema, curriculumReferencesForClass } from '@teachme/shared';
import { ConflictError, ForbiddenError } from '@/lib/errors.js';
import { createTestService } from './community-test-support.js';

test('admin quiz publications are class-wide, reveal results after answering, and accept one answer', async () => {
  const { service } = createTestService();
  const quizInput = CreateAdminPublicationSchema.parse({
    type: 'QUIZ',
    titre: 'Calcul mental',
    contenu: 'Combien font 7 fois 8 ?',
    quizOptions: ['54', '56', '64'],
    quizCorrectIndex: 1,
  });
  const quiz = await service.createAdminPublication('admin', quizInput);
  const studentFeed = await service.getClassCommunity('student-one');
  const quizBeforeAnswer = studentFeed.feed.items
    .flatMap((entry) => entry.kind === 'publication' ? [entry.item] : [])
    .find((item) => item.id === quiz.id);
  assert.ok(quizBeforeAnswer?.quiz);
  assert.equal(quizBeforeAnswer.quiz.correctAnswerIndex, undefined);
  assert.equal(quizBeforeAnswer.quiz.responseCounts, undefined);

  const response = await service.answerGlobalQuiz('student-one', quiz.id, 1);
  assert.equal(response.quiz?.myAnswerIndex, 1);
  assert.equal(response.quiz?.correctAnswerIndex, 1);
  assert.deepEqual(response.quiz?.responseCounts, [0, 1, 0]);
  const studentBadges = (await service.getProfileLearning('student-one')).badges;
  assert.equal(studentBadges.some((badge) => badge.category === 'QUIZ'), true);
  await assert.rejects(
    service.answerGlobalQuiz('student-one', quiz.id, 0),
    ConflictError,
  );
  const otherStudentFeed = await service.getClassCommunity('student-two');
  const quizForOtherStudent = otherStudentFeed.feed.items
    .flatMap((entry) => entry.kind === 'publication' ? [entry.item] : [])
    .find((item) => item.id === quiz.id);
  assert.equal(quizForOtherStudent?.quiz?.correctAnswerIndex, undefined);
  assert.equal(quizForOtherStudent?.quiz?.responseCounts, undefined);

  await service.toggleCommunityPostLike('student-two', quiz.id);
  await service.createCommunityComment('student-two', quiz.id, { content: 'Merci pour le quiz !' });
  const updatedFeed = await service.getClassCommunity('student-two');
  const updatedQuiz = updatedFeed.feed.items
    .flatMap((entry) => entry.kind === 'publication' ? [entry.item] : [])
    .find((item) => item.id === quiz.id);
  assert.equal(updatedQuiz?.likedByMe, true);
  assert.equal(updatedQuiz?.comments[0]?.content, 'Merci pour le quiz !');
});

test('class program courses retain their school year, chapter and resource type', async () => {
  const { service } = createTestService();
  const course = await service.createCourse('admin', {
    titre: 'Fractions équivalentes',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Comparer des fractions à partir de représentations simples.',
    anneeScolaire: '2026-2027',
    typeRessource: 'EXERCICE',
    chapitre: 'Nombres et calculs',
    isPublic: false,
  });

  const program = await service.listCourses('student-one');
  assert.equal(program.items.some((item) =>
    item.id === course.id &&
    item.anneeScolaire === '2026-2027' &&
    item.typeRessource === 'EXERCICE' &&
    item.chapitre === 'Nombres et calculs',
  ), true);
  assert.equal((await service.listCourses('student-two')).items.some((item) => item.id === course.id), true);
});

test('French curriculum references map all standard classes to their published grade cycle', () => {
  for (const grade of ['CP', 'CE1', 'CE2']) {
    assert.match(curriculumReferencesForClass(grade)[0]?.gradeBand ?? '', /Cycle 2/);
  }
  for (const grade of ['CM1', 'CM2', '6e']) {
    assert.match(curriculumReferencesForClass(grade)[0]?.gradeBand ?? '', /Cycle 3/);
  }
  for (const grade of ['5e', '4e', '3e']) {
    assert.match(curriculumReferencesForClass(grade)[0]?.gradeBand ?? '', /Cycle 4/);
  }
  for (const grade of ['Seconde', 'Première', 'Terminale']) {
    assert.equal(curriculumReferencesForClass(grade).length, 2);
  }
});

test('class coding contests expose correct-answer standings between groups', async () => {
  const { service, store } = createTestService();
  await store.update((db) => {
    db.classGroups.push(
      {
        id: 'contest-group-one',
        classeId: 'cls-college-3e',
        ordinal: 1,
        memberIds: ['student-one'],
        delegateId: null,
        electionId: 'contest-election-one',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'contest-group-two',
        classeId: 'cls-college-3e',
        ordinal: 2,
        memberIds: ['student-two'],
        delegateId: null,
        electionId: 'contest-election-two',
        createdAt: new Date().toISOString(),
      },
    );
  });
  const contest = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'CONCOURS',
    titre: 'Défi de logique',
    contenu: 'Suivez la boucle et choisissez le résultat final.',
    classeId: 'cls-college-3e',
    quizOptions: ['2', '4'],
    quizCorrectIndex: 1,
  }));
  await service.answerGlobalQuiz('student-one', contest.id, 1);
  await service.answerGlobalQuiz('student-two', contest.id, 0);

  const feed = await service.getClassCommunity('student-two');
  const result = feed.feed.items
    .flatMap((entry) => entry.kind === 'publication' ? [entry.item] : [])
    .find((publication) => publication.id === contest.id);
  assert.deepEqual(result?.contestGroupScores, [
    { ordinal: 1, score: 1 },
    { ordinal: 2, score: 0 },
  ]);
});

test('student learning profile returns only consented grades and badges belonging to that student', async () => {
  const { service, store } = createTestService();
  await store.update((db) => {
    db.bulletins.push(
      {
        id: 'student-one-consented',
        etudiantId: 'student-one',
        periode: 'Trimestre 1',
        encryptedPayload: JSON.stringify({
          moyenneGenerale: 14.25,
          matieresNotes: 'Mathématiques : 15/20\nFrançais : 13,5/20',
          etablissement: 'Privé',
          appreciation: 'Privée',
        }),
        fingerprint: 'fingerprint-one',
        attachmentStorageKey: null,
        attachmentName: null,
        profileSummaryConsent: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'student-one-no-consent',
        etudiantId: 'student-one',
        periode: 'Trimestre 2',
        encryptedPayload: JSON.stringify({ moyenneGenerale: 18, matieresNotes: 'Sciences : 18/20' }),
        fingerprint: 'fingerprint-two',
        attachmentStorageKey: null,
        attachmentName: null,
        profileSummaryConsent: false,
        createdAt: '2026-02-01T00:00:00.000Z',
      },
      {
        id: 'student-two-consented',
        etudiantId: 'student-two',
        periode: 'Trimestre 1',
        encryptedPayload: JSON.stringify({ moyenneGenerale: 19, matieresNotes: 'Sciences : 19/20' }),
        fingerprint: 'fingerprint-three',
        attachmentStorageKey: null,
        attachmentName: null,
        profileSummaryConsent: true,
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    );
    db.profileBadges.push({
      id: 'badge-student-one',
      userId: 'student-one',
      code: 'quiz-first-correct',
      title: 'Premier quiz réussi',
      description: 'Bonne réponse.',
      category: 'QUIZ',
      earnedAt: '2026-01-03T00:00:00.000Z',
    });
  });

  const learning = await service.getProfileLearning('student-one');
  assert.equal(learning.bulletins.length, 1);
  assert.equal(learning.bulletins[0]?.average, 14.25);
  assert.deepEqual(learning.bulletins[0]?.subjects, [
    { name: 'Mathématiques', score: 15 },
    { name: 'Français', score: 13.5 },
  ]);
  assert.equal(JSON.stringify(learning).includes('Privée'), false);
  assert.equal(JSON.stringify(learning).includes('student-two'), false);
  assert.equal(learning.badges.length, 1);
});

test('event registrations and first correct contest responses award profile badges', async () => {
  const { service } = createTestService();
  const event = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'EVENEMENT',
    titre: 'Rencontre des métiers',
    contenu: 'Rencontrez des bénévoles et découvrez plusieurs métiers.',
  }));
  const registeredEvent = await service.participateInEvent('student-one', event.id);
  assert.equal(registeredEvent.isRegisteredForEvent, true);
  assert.equal(registeredEvent.eventParticipantCount, 1);

  const contest = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'CONCOURS',
    titre: 'Défi de calcul',
    contenu: 'Répondez juste le plus vite possible.',
    quizOptions: ['2', '4'],
    quizCorrectIndex: 1,
  }));
  await service.answerGlobalQuiz('student-one', contest.id, 1);
  await service.answerGlobalQuiz('student-two', contest.id, 1);
  const firstStudentBadges = (await service.getProfileLearning('student-one')).badges;
  const secondStudentBadges = (await service.getProfileLearning('student-two')).badges;
  assert.equal(firstStudentBadges.some((badge) => badge.category === 'CONCOURS'), true);
  assert.equal(secondStudentBadges.some((badge) => badge.category === 'CONCOURS'), false);
  assert.equal(firstStudentBadges.some((badge) => badge.category === 'EVENEMENT'), true);
});

test('only the superadmin can upload assets to a public course', async () => {
  let uploadCount = 0;
  const { service } = createTestService(false, {
    put: async () => {
      uploadCount += 1;
      return { path: 'teachme/images/test.png', url: 'https://example.test/test.png' };
    },
  });
  const privateCourse = await service.createCourse('admin', {
    titre: 'Cours privé',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Un cours réservé à la classe.',
    isPublic: false,
  });
  const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  await assert.rejects(
    service.uploadPublicCourseAsset('admin', privateCourse.id, { originalName: 'lesson.png', buffer: image }),
    ForbiddenError,
  );
  await assert.rejects(
    service.uploadPublicCourseAsset('student-one', privateCourse.id, { originalName: 'lesson.png', buffer: image }),
    ForbiddenError,
  );
  assert.equal(uploadCount, 0);

  const publicCourse = await service.createCourse('admin', {
    titre: 'Cours public',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Un cours pédagogique public.',
    isPublic: true,
  });
  const updated = await service.uploadPublicCourseAsset('admin', publicCourse.id, {
    originalName: 'lesson.png',
    buffer: image,
  });
  assert.equal(uploadCount, 1);
  assert.equal(updated.assets?.[0]?.url, 'https://example.test/test.png');
});

