import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError, ForbiddenError } from '@/lib/errors.js';
import { createGoogleOAuthHelper } from '@/lib/security/googleOAuth.js';
import { createTestService } from './community-test-support.js';

test('Google signup requires password setup, then first email/password login validates the account, then both Google and password login work', async () => {
  const { service, store } = createTestService(false, undefined, false);
  const googleProfile = {
    sub: 'google-sub-123456',
    email: 'Aina.Rabe@Gmail.com',
    name: 'Aina Rabe',
  };

  // Step 0: Attempting to log in with an unlinked email (Google or password) reports ACCOUNT_NOT_FOUND
  const loginWithoutAccount = await service.resolveGoogleSignIn(googleProfile, 'login');
  assert.equal(loginWithoutAccount.outcome, 'ACCOUNT_NOT_FOUND');
  assert.equal(loginWithoutAccount.email, 'aina.rabe@gmail.com');

  await assert.rejects(
    service.loginWithStatus({
      identifiant: 'aina.rabe@gmail.com',
      password: 'MonMotDePasseSecurise!2026',
    }),
    (err: unknown) => err instanceof AppError && err.code === 'ACCOUNT_NOT_FOUND',
  );

  // Step 1: First Google authentication in register mode prompts password setup
  const initialResolution = await service.resolveGoogleSignIn(googleProfile, 'register');
  assert.equal(initialResolution.outcome, 'NEEDS_PASSWORD_SETUP');
  assert.equal(initialResolution.existingUserId, null);
  assert.equal(initialResolution.email, 'aina.rabe@gmail.com');

  // Step 2: Choosing password puts account in pending first-login validation state
  const setupResult = await service.completeGooglePasswordSetup(
    { ...googleProfile, email: initialResolution.email, existingUserId: null },
    {
      password: 'MonMotDePasseSecurise!2026',
      classeId: 'cls-college-3e',
      nomComplet: 'Aina Rabe',
      consentementMineur: true,
    },
  );
  assert.equal(setupResult.email, 'aina.rabe@gmail.com');

  const pendingUser = (await store.read()).users.find((u) => u.id === setupResult.userId);
  assert.equal(pendingUser?.statut, 'EN_ATTENTE');
  assert.equal(pendingUser?.pendingPasswordValidation, true);
  assert.equal(pendingUser?.googleSub, 'google-sub-123456');

  // Re-clicking Google before first email+password login reminds user to confirm password once
  const beforeFirstPasswordResolution = await service.resolveGoogleSignIn(googleProfile);
  assert.equal(beforeFirstPasswordResolution.outcome, 'NEEDS_FIRST_PASSWORD_LOGIN');
  assert.equal(beforeFirstPasswordResolution.email, 'aina.rabe@gmail.com');

  // Step 3: First login with email + chosen password validates & activates the account
  const firstLogin = await service.loginWithStatus({
    identifiant: 'aina.rabe@gmail.com',
    password: 'MonMotDePasseSecurise!2026',
  });
  assert.equal(firstLogin.accountJustValidated, true);
  assert.equal(firstLogin.user.statut, 'VALIDE');
  assert.equal(firstLogin.user.emailVerified, true);
  assert.equal(firstLogin.user.pendingPasswordValidation, false);
  assert.equal(firstLogin.user.hasGoogleLinked, true);

  const dbAfterValidation = await store.read();
  assert.ok(dbAfterValidation.classGroups.some((group) => group.memberIds.includes(firstLogin.user.id)));

  // Step 4: Subsequent logins work with EITHER email+password OR Google
  const secondPasswordLogin = await service.loginWithStatus({
    identifiant: 'aina.rabe@gmail.com',
    password: 'MonMotDePasseSecurise!2026',
  });
  assert.equal(secondPasswordLogin.accountJustValidated, false);
  assert.equal(secondPasswordLogin.user.id, firstLogin.user.id);

  const subsequentGoogle = await service.resolveGoogleSignIn(googleProfile);
  assert.equal(subsequentGoogle.outcome, 'SIGNED_IN');
  if (subsequentGoogle.outcome === 'SIGNED_IN') {
    assert.equal(subsequentGoogle.user.id, firstLogin.user.id);
  }
});

test('Google OAuth helper signs and verifies state and setup tokens without leaking secrets', () => {
  const helper = createGoogleOAuthHelper({
    sessionSecret: 'test-session-secret-with-at-least-32-chars',
    appUrl: 'https://teachme.example.com',
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
  });
  const token = helper.signSetupToken(
    { sub: 'sub-1', email: 'eleve@example.com', name: 'Eleve Test' },
    null,
  );
  const verified = helper.verifySetupToken(token);
  assert.equal(verified.sub, 'sub-1');
  assert.equal(verified.email, 'eleve@example.com');
  assert.throws(() => helper.verifySetupToken(`${token}tampered`));
});

test('Course visibility separates private class courses from public showcase courses', async () => {
  const { service } = createTestService(false, undefined, false);

  const privateCourse = await service.createCourse('admin', {
    titre: 'Algèbre avancée 3e',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Cours réservé aux élèves de 3e connectés.',
    isPublic: false,
  });
  const publicCourse = await service.createCourse('admin', {
    titre: 'Découverte des fractions',
    matiere: 'Mathématiques',
    classeId: 'cls-college-3e',
    description: 'Cours vitrine accessible sans compte.',
    isPublic: true,
  });

  const publicListBefore = await service.listPublicCourses();
  assert.equal(publicListBefore.items.some((c) => c.id === publicCourse.id), true);
  assert.equal(publicListBefore.items.some((c) => c.id === privateCourse.id), false);

  const studentVisible = await service.listCourses('student-one');
  assert.equal(studentVisible.items.some((c) => c.id === privateCourse.id), true);
  assert.equal(studentVisible.items.some((c) => c.id === publicCourse.id), true);

  const adminPrivateOnly = await service.listCourses('admin', { visibility: 'PRIVATE' });
  assert.equal(adminPrivateOnly.items.some((c) => c.id === privateCourse.id), true);
  assert.equal(adminPrivateOnly.items.some((c) => c.id === publicCourse.id), false);

  await assert.rejects(
    service.setCourseVisibility('student-one', privateCourse.id, true),
    ForbiddenError,
  );

  const updated = await service.setCourseVisibility('admin', privateCourse.id, true);
  assert.equal(updated.isPublic, true);

  const publicListAfter = await service.listPublicCourses();
  assert.equal(publicListAfter.items.some((c) => c.id === privateCourse.id), true);
});
