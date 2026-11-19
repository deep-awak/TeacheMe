import assert from 'node:assert/strict';
import test from 'node:test';
import { RegisterSchema, VerifyEmailSchema } from '@teachme/shared';
import { ForbiddenError, ValidationError } from '../../../../apps/backend/src/lib/errors.js';
import { createTestService } from './community-test-support.js';

test('public registration stays pending until the correct six-digit email code is verified', async () => {
  const { service, store } = createTestService();
  const registration = await service.register(RegisterSchema.parse({
    identifiant: 'new.student',
    emailFoyer: 'new.student@example.test',
    nomComplet: 'Nouvel élève',
    classeId: 'cls-college-3e',
    password: 'a-secure-password-123',
    confirmationMotDePasse: 'a-secure-password-123',
    consentementMineur: true,
  }));

  assert.match(registration.verificationCode, /^\d{6}$/);
  assert.equal(registration.user.statut, 'EN_ATTENTE');
  assert.equal(registration.user.emailVerified, false);
  const pendingUser = (await store.read()).users.find((user) => user.id === registration.user.id);
  assert.ok(pendingUser?.emailVerificationTokenHash);
  assert.notEqual(pendingUser?.emailVerificationTokenHash, registration.verificationCode);
  assert.equal(VerifyEmailSchema.safeParse({
    email: 'new.student@example.test',
    code: registration.verificationCode,
  }).success, true);
  assert.equal(VerifyEmailSchema.safeParse({
    email: 'new.student@example.test',
    code: '12345',
  }).success, false);
  await assert.rejects(
    service.login({ identifiant: 'new.student', password: 'a-secure-password-123' }),
    ForbiddenError,
  );
  await assert.rejects(
    service.verifyEmail('new.student@example.test', '000000'),
    ValidationError,
  );

  const verified = await service.verifyEmail(
    'new.student@example.test',
    registration.verificationCode,
  );
  assert.equal(verified.statut, 'VALIDE');
  assert.equal(verified.emailVerified, true);
  assert.equal(verified.emailVerificationRequired, false);
  await assert.rejects(
    service.verifyEmail('new.student@example.test', registration.verificationCode),
    ValidationError,
  );
  assert.equal(
    (await store.read()).users.find((user) => user.id === verified.id)?.emailVerificationTokenHash,
    null,
  );
});

test('verification codes expire after their validity window', async () => {
  const { service, store } = createTestService();
  const registration = await service.register(RegisterSchema.parse({
    identifiant: 'expired.student',
    emailFoyer: 'expired.student@example.test',
    nomComplet: 'Élève temporaire',
    classeId: 'cls-college-3e',
    password: 'a-secure-password-123',
    confirmationMotDePasse: 'a-secure-password-123',
    consentementMineur: true,
  }));
  await store.update((db) => {
    const user = db.users.find((candidate) => candidate.id === registration.user.id);
    if (user) user.emailVerificationExpiresAt = new Date(Date.now() - 1).toISOString();
  });

  await assert.rejects(
    service.verifyEmail('expired.student@example.test', registration.verificationCode),
    ValidationError,
  );
});

test('beneficiary verification requires password setup, and resend rotates the one-time code', async () => {
  const { service, store } = createTestService();
  await service.createBeneficiary('admin', {
    identifiant: 'invited.student',
    emailFoyer: 'invited.student@example.test',
    nomComplet: 'Élève invité',
    classeId: 'cls-college-3e',
    consentementMineur: true,
  });
  const resent = await service.prepareVerificationResend('invited.student@example.test');

  assert.ok(resent);
  assert.match(resent.code, /^\d{6}$/);
  await assert.rejects(
    service.verifyEmail('invited.student@example.test', resent.code),
    /Choisissez un mot de passe/,
  );
  const verified = await service.verifyEmail(
    'invited.student@example.test',
    resent.code,
    'new-secure-password',
  );

  assert.equal(verified.emailVerified, true);
  assert.equal(
    (await store.read()).users.find((user) => user.id === verified.id)?.requiresPasswordSetup,
    false,
  );
});
