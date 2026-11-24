import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from '@/lib/config.js';
import { ServiceUnavailableError } from '@/lib/errors.js';
import { createRegistrationEmailService, type SmtpMailPayload } from '@/lib/emailService.js';

function createConfig(overrides: NodeJS.ProcessEnv = {}) {
  return loadConfig({
    DATABASE_URL: 'postgresql://user:password@localhost:5432/teachme',
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: '465',
    SMTP_USER: 'teachme.test@gmail.com',
    SMTP_PASS: 'app-password-16ch',
    SMTP_FROM_EMAIL: 'TeachMe <teachme.test@gmail.com>',
    ...overrides,
  });
}

test('sends verification email through Google SMTP with escaped user content', async () => {
  let capturedHost = '';
  let capturedPort = 0;
  let capturedSecure = false;
  let sentMail: SmtpMailPayload | null = null;

  const service = createRegistrationEmailService(createConfig(), (smtp) => {
    capturedHost = smtp.host;
    capturedPort = smtp.port;
    capturedSecure = smtp.secure;
    return {
      async sendMail(mail) {
        sentMail = mail;
      },
    };
  });

  await service.sendVerification({
    email: 'student@example.com',
    name: '<Student>',
    code: '012345',
  });

  assert.equal(capturedHost, 'smtp.gmail.com');
  assert.equal(capturedPort, 465);
  assert.equal(capturedSecure, true);
  assert.ok(sentMail);
  const message = sentMail as SmtpMailPayload;
  assert.equal(message.to, 'student@example.com');
  assert.equal(message.from, 'TeachMe <teachme.test@gmail.com>');
  assert.match(message.html, /&lt;Student&gt;/);
  assert.doesNotMatch(message.html, /<Student>/);
  assert.match(message.text, /012345/);
  assert.match(message.text, /10 minutes/);
});

test('reports Google SMTP authentication and transport failures as service unavailable', async () => {
  const originalConsoleError = console.error;
  const loggedMessages: string[] = [];

  try {
    console.error = (message?: unknown) => loggedMessages.push(String(message));

    const authErrorService = createRegistrationEmailService(createConfig(), () => ({
      async sendMail() {
        const err = new Error('Invalid login for student@example.com') as Error & { code?: string };
        err.code = 'EAUTH';
        throw err;
      },
    }));

    await assert.rejects(
      authErrorService.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
      (error: unknown) =>
        error instanceof ServiceUnavailableError &&
        error.message.includes('Google SMTP') &&
        error.message.includes('mot de passe d’application Google'),
    );
    assert.match(loggedMessages[0] ?? '', /EAUTH/);
    assert.doesNotMatch(loggedMessages[0] ?? '', /student@example\.com/);

    const networkErrorService = createRegistrationEmailService(createConfig(), () => ({
      async sendMail() {
        throw new Error('ECONNREFUSED');
      },
    }));
    await assert.rejects(
      networkErrorService.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
      ServiceUnavailableError,
    );
  } finally {
    console.error = originalConsoleError;
  }
});

test('requires Google SMTP credentials when email verification is enabled in production', async () => {
  const service = createRegistrationEmailService(
    createConfig({ SMTP_USER: '', SMTP_PASS: '', SMTP_FROM_EMAIL: '' }),
  );
  await assert.rejects(
    service.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
    ServiceUnavailableError,
  );

  const disabledProdConfig = loadConfig({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://user:password@localhost:5432/teachme',
    APP_URL: 'https://teachme.example.com',
    SESSION_SECRET: 's'.repeat(32),
    BULLETIN_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
  });
  assert.equal(disabledProdConfig.emailVerificationEnabled, false);
  assert.equal(disabledProdConfig.smtp, null);

  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:password@localhost:5432/teachme',
        APP_URL: 'https://teachme.example.com',
        SESSION_SECRET: 's'.repeat(32),
        BULLETIN_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
        EMAIL_VERIFICATION_ENABLED: 'true',
      }),
    /SMTP_USER et SMTP_PASS sont obligatoires en production/,
  );
});
