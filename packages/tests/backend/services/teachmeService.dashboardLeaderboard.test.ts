import assert from 'node:assert/strict';
import test from 'node:test';
import { ForbiddenError } from '@/lib/errors.js';
import { createTestService } from './community-test-support.js';

test('dashboard recommends courses matching student class and weak bulletin subjects first', async () => {
  const { service, store } = createTestService();

  const mathCourse = await service.createCourse('admin', {
    titre: 'Équations du premier degré',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Résoudre pas à pas les équations linéaires.',
    isPublic: true,
    videoId: 'dQw4w9WgXcQ',
  });
  await service.createCourse('admin', {
    titre: 'Analyse littéraire avancée',
    matiere: 'Français',
    classeId: 'cls-college-3e',
    description: 'Méthodologie du commentaire composé.',
    isPublic: true,
  });
  const otherClassCourse = await service.createCourse('admin', {
    titre: 'Nombres complexes (Terminale)',
    matiere: 'Mathématiques',
    classeId: 'cls-lycee-terminale',
    description: 'Cours réservé à la Terminale.',
    isPublic: true,
  });

  await store.update((db) => {
    db.bulletins.push({
      id: 'bul-weak-math',
      etudiantId: 'student-one',
      periode: 'Trimestre 1',
      encryptedPayload: JSON.stringify({
        moyenneGenerale: 11.5,
        matieresNotes: 'Mathématiques : 7,5/20\nFrançais : 16/20',
      }),
      fingerprint: 'fp-weak',
      attachmentStorageKey: null,
      attachmentName: null,
      profileSummaryConsent: true,
      createdAt: new Date().toISOString(),
    });
  });

  const insights = await service.getDashboardInsights('student-one');
  assert.equal(insights.weakSubjects[0]?.matiere, 'Mathématiques');
  assert.equal(insights.weakSubjects[0]?.averageScore, 7.5);
  assert.equal(insights.recommendedCourses[0]?.course.id, mathCourse.id);
  assert.equal(insights.recommendedCourses[0]?.priority, 'WEAK_POINT');
  assert.equal(
    insights.recommendedCourses.some((item) => item.course.id === otherClassCourse.id),
    false,
  );
  assert.ok(insights.continueLearning.length >= 1);
  assert.equal(insights.weeklyStreak.length, 7);
});

test('completing a course awards XP idempotently and updates Duolingo leaderboard privacy-safely', async () => {
  const { service } = createTestService();

  const course = await service.createCourse('admin', {
    titre: 'Théorème de Thalès',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Application du théorème de Thalès en géométrie.',
    isPublic: true,
  });

  const firstCompletion = await service.completeCourse('student-one', course.id, { quizScore: 100 });
  assert.equal(firstCompletion.alreadyCompleted, false);
  assert.equal(firstCompletion.xpEarned, 35);
  assert.equal(firstCompletion.totalXp, 35);

  const repeatCompletion = await service.completeCourse('student-one', course.id, { quizScore: 100 });
  assert.equal(repeatCompletion.alreadyCompleted, true);
  assert.equal(repeatCompletion.xpEarned, 0);
  assert.equal(repeatCompletion.totalXp, 35);

  const leaderboard = await service.getLeaderboard('student-one', { scope: 'classe' });
  assert.equal(leaderboard.scope, 'classe');
  assert.equal(leaderboard.entries[0]?.userId, 'student-one');
  assert.equal(leaderboard.entries[0]?.rank, 1);
  assert.equal(leaderboard.entries[0]?.weeklyXp, 35);
  assert.equal(leaderboard.entries[0]?.isCurrentUser, true);
  assert.equal(leaderboard.nextLeague?.name, 'ARGENT');
  assert.equal(JSON.stringify(leaderboard).includes('emailFoyer'), false);
  assert.equal(JSON.stringify(leaderboard).includes('@'), false);

  await assert.rejects(
    service.getLeaderboard('student-one', { classeId: 'cls-lycee-terminale' }),
    ForbiddenError,
  );
});
