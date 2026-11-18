import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CreateAdminPublicationSchema,
  CreateEventProposalSchema,
} from '../../../frontend/src/shared/schemas.js';
import { ConflictError, ForbiddenError } from '../errors.js';
import { createTeachMeService } from './teachmeService.js';
import {
  createEmptyTeachMeDatabase,
  type DataStore,
  type StoredUser,
  type TeachMeDatabase,
} from '../store/jsonStore.js';

function createTestService(demoMode = false) {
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
    demoMode,
  });
  return { service, store };
}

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
  const quizBeforeAnswer = studentFeed.globalPublications.find((item) => item.id === quiz.id);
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
  const quizForOtherStudent = otherStudentFeed.globalPublications.find((item) => item.id === quiz.id);
  assert.equal(quizForOtherStudent?.quiz?.correctAnswerIndex, undefined);
  assert.equal(quizForOtherStudent?.quiz?.responseCounts, undefined);

  await service.toggleCommunityPostLike('student-two', quiz.id);
  await service.createCommunityComment('student-two', quiz.id, { content: 'Merci pour le quiz !' });
  const updatedFeed = await service.getClassCommunity('student-two');
  const updatedQuiz = updatedFeed.globalPublications.find((item) => item.id === quiz.id);
  assert.equal(updatedQuiz?.likedByMe, true);
  assert.equal(updatedQuiz?.comments[0]?.content, 'Merci pour le quiz !');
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

test('profiles can change their illustrated avatar and admin news can include curated media', async () => {
  const { service } = createTestService();
  const user = await service.updateProfile('student-one', {
    nomComplet: 'Utilisateur student-one',
    classeId: 'cls-college-3e',
    bio: '',
    avatarId: 17,
  });
  assert.equal(user.avatarId, 17);

  const invalidVideo = CreateAdminPublicationSchema.safeParse({
    type: 'ANNONCE',
    titre: 'Une vidéo pédagogique',
    contenu: 'Une publication de démonstration avec un lien vidéo.',
    videoId: 'https://example.com/video',
  });
  assert.equal(invalidVideo.success, false);

  const publication = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'LECON',
    titre: 'Découverte des sciences',
    contenu: 'Une publication illustrée pour la démonstration.',
    imageKey: 'COLLABORATION',
    videoId: 'sCouWwl0wBw',
  }));
  assert.equal(publication.imageKey, 'COLLABORATION');
  assert.equal(publication.videoId, 'sCouWwl0wBw');
  assert.equal(Number.isInteger(publication.author.avatarId), true);
});

test('local demo controls start a registered session and close a real delegate vote immediately', async () => {
  const { service, store } = createTestService(true);
  const now = new Date();
  await store.update((db) => {
    db.sessions.push({
      id: 'demo-session',
      animateurId: 'admin',
      classeId: 'cls-college-3e',
      classeIds: ['cls-college-3e'],
      matiere: 'Mathématiques',
      theme: 'Live de démonstration',
      dateHeure: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      dateFin: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(),
      dureeMinutes: 60,
      nbPlaces: 5,
      statut: 'OUVERTE',
      inscritsIds: ['student-one', 'student-two'],
      selectionnesIds: [],
      createdAt: now.toISOString(),
    });
    db.classGroups.push({
      id: 'group-one',
      classeId: 'cls-college-3e',
      ordinal: 1,
      memberIds: ['student-one', 'student-two'],
      delegateId: null,
      electionId: 'election-one',
      createdAt: now.toISOString(),
    });
    db.delegateElections.push({
      id: 'election-one',
      groupId: 'group-one',
      candidateIds: ['student-one', 'student-two'],
      votedUserIds: [],
      voteCounts: { 'student-one': 0, 'student-two': 0 },
      startedAt: now.toISOString(),
      closesAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      status: 'OUVERTE',
      winnerId: null,
    });
  });

  await service.castDelegateVote('student-one', 'election-one', 'student-one');
  const launched = await service.launchDemoSession('admin', 'demo-session');
  assert.equal(launched.statut, 'EN_COURS');
  assert.equal(launched.selectionnesCount, 2);
  const election = await service.closeDemoElection('admin', 'election-one');
  assert.equal(election.status, 'CLOTUREE');
  assert.equal(election.winnerName, 'Utilisateur student-one');
  assert.equal(
    (await service.getProfileLearning('student-one')).badges.some((badge) => badge.category === 'ELECTION'),
    true,
  );
});

test('volunteer event proposals require admin publication and do not expose contact details in class feeds', async () => {
  const { service } = createTestService();
  const proposal = await service.createEventProposal(
    CreateEventProposalSchema.parse({
      nomComplet: 'Bénévole Exemple',
      email: 'benevole@example.test',
      titre: 'Découverte des métiers',
      type: 'DECOUVERTE_METIERS',
      format: 'EN_LIGNE',
      periodeSouhaitee: 'Pendant les vacances',
      description: 'Une rencontre pour découvrir plusieurs métiers et poser des questions.',
      engagementBenevole: true,
      consentementCoordonnees: true,
    }),
  );

  await assert.rejects(
    service.publishEventProposal('student-one', proposal.id),
    ForbiddenError,
  );
  const publication = await service.publishEventProposal('admin', proposal.id);
  assert.equal(publication.type, 'EVENEMENT');
  assert.equal(publication.eventPeriod, 'Pendant les vacances');
  assert.equal(publication.contenu, proposal.description);
  const feed = await service.getClassCommunity('student-one');
  const feedJson = JSON.stringify(feed);
  assert.match(feedJson, /Découverte des métiers/);
  assert.doesNotMatch(feedJson, /benevole@example\.test|Bénévole Exemple/);
  await assert.rejects(
    service.publishEventProposal('admin', proposal.id),
    ConflictError,
  );
});

