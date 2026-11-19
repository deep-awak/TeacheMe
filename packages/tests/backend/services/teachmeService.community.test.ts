import assert from 'node:assert/strict';
import test from 'node:test';
import { CreateAdminPublicationSchema, CreateEventProposalSchema } from '@teachme/shared';
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors.js';
import { createTestService } from './community-test-support.js';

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

test('class feeds include their class news and global announcements but hide other classes', async () => {
  const { service, store } = createTestService();
  await store.update((db) => {
    db.users.push({
      id: 'student-other-class',
      identifiant: 'student-other-class',
      emailFoyer: 'other-class@example.test',
      nomComplet: 'Élève autre classe',
      passwordHash: 'hash',
      role: 'ETUDIANT_EXTERNE',
      statut: 'VALIDE',
      classeId: 'cls-primaire-cm2',
      bio: '',
      createdAt: new Date().toISOString(),
    });
  });
  const classNews = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'ANNONCE',
    titre: 'Information pour la troisième',
    contenu: 'Cette annonce concerne uniquement la classe de troisième.',
    classeId: 'cls-college-3e',
  }));
  const otherClassNews = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'ANNONCE',
    titre: 'Information pour le CM2',
    contenu: 'Cette annonce concerne uniquement la classe de CM2.',
    classeId: 'cls-primaire-cm2',
  }));
  const globalNews = await service.createAdminPublication('admin', CreateAdminPublicationSchema.parse({
    type: 'ANNONCE',
    titre: 'Information pour tous',
    contenu: 'Cette annonce est visible par toutes les classes.',
  }));

  const feed = await service.getClassCommunity('student-one');
  const visibleIds = feed.feed.items
    .filter((entry) => entry.kind === 'publication')
    .map((entry) => entry.item.id);
  assert.ok(visibleIds.includes(classNews.id));
  assert.ok(visibleIds.includes(globalNews.id));
  assert.ok(!visibleIds.includes(otherClassNews.id));

  await assert.rejects(
    service.createCommunityComment('student-other-class', classNews.id, { content: 'Commentaire hors classe.' }),
    NotFoundError,
  );
  await assert.rejects(
    service.toggleCommunityPostLike('student-other-class', classNews.id),
    NotFoundError,
  );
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

