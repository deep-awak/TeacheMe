import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from '../../../../apps/backend/server/config.js';
import { ServiceUnavailableError } from '../../../../apps/backend/server/errors.js';
import { createRegistrationEmailService } from '../../../../apps/backend/server/services/emailService.js';

function createConfig(overrides: NodeJS.ProcessEnv = {}) {
  return loadConfig({
    DATABASE_URL: 'postgresql://user:password@localhost:5432/teachme',
    RESEND_API_KEY: 're_test_secret',
    RESEND_FROM_EMAIL: 'TeachMe <noreply@example.com>',
    ...overrides,
  });
}

test('sends verification email through Resend HTTPS with escaped user content', async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl = '';
  let requestHeaders: HeadersInit | undefined;
  let requestBody = '';
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestHeaders = init?.headers;
    requestBody = String(init?.body);
    return new Response('{}', { status: 200 });
  };

  try {
    const service = createRegistrationEmailService(createConfig());
    await service.sendVerification({
      email: 'student@example.com',
      name: '<Student>',
      code: '012345',
    });

    assert.equal(requestUrl, 'https://api.resend.com/emails');
    assert.equal(new Headers(requestHeaders).get('authorization'), 'Bearer re_test_secret');
    const message = JSON.parse(requestBody) as { to: string[]; html: string; text: string; from: string };
    assert.deepEqual(message.to, ['student@example.com']);
    assert.equal(message.from, 'TeachMe <noreply@example.com>');
    assert.match(message.html, /&lt;Student&gt;/);
    assert.doesNotMatch(message.html, /<Student>/);
    assert.match(message.text, /012345/);
    assert.match(message.text, /10 minutes/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('reports Resend HTTP and transport failures as service unavailable', async () => {
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const service = createRegistrationEmailService(createConfig());
  const loggedMessages: string[] = [];

  try {
    console.error = (message?: unknown) => loggedMessages.push(String(message));
    globalThis.fetch = async () => new Response(JSON.stringify({
      message: 'Testing email recipient is not allowed: student@example.com',
    }), { status: 403 });
    await assert.rejects(
      service.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
      (error: unknown) => error instanceof ServiceUnavailableError &&
        error.message.includes('HTTP 403') &&
        error.message.includes('restrictions de destinataires'),
    );
    assert.match(loggedMessages[0] ?? '', /Testing email recipient is not allowed/);
    assert.doesNotMatch(loggedMessages[0] ?? '', /student@example\.com/);

    globalThis.fetch = async () => {
      throw new TypeError('network unavailable');
    };
    await assert.rejects(
      service.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
      ServiceUnavailableError,
    );
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
  }
});

test('requires Resend configuration before sending and in production', async () => {
  const service = createRegistrationEmailService(
    createConfig({ RESEND_API_KEY: '', RESEND_FROM_EMAIL: '' }),
  );
  await assert.rejects(
    service.sendVerification({ email: 'student@example.com', name: 'Student', code: '123456' }),
    ServiceUnavailableError,
  );

  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:password@localhost:5432/teachme',
        APP_URL: 'https://teachme.example.com',
        SESSION_SECRET: 's'.repeat(32),
        BULLETIN_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
      }),
    /RESEND_API_KEY et RESEND_FROM_EMAIL sont obligatoires en production/,
  );
});
