import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp } from './testAppHarness.js';

function extractPopupPayload(html: string): Record<string, unknown> {
  const match = html.match(/var payload = (\{[\s\S]*?\});/);
  if (!match?.[1]) {
    throw new Error(`Popup payload introuvable dans le HTML: ${html}`);
  }
  return JSON.parse(match[1]) as Record<string, unknown>;
}

describe('Auth & Google OAuth API integration (/api/auth/*)', () => {
  it('returns 503 JSON when Google OAuth credentials are missing', async () => {
    const { app } = await createTestApp({ googleOAuthConfigured: false });
    const res = await request(app).get('/api/auth/google/url');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('rejects invalid, missing, or tampered OAuth callback state/codes without crashing (no 500)', async () => {
    const { app } = await createTestApp();

    const missingState = await request(app).get('/api/auth/google/callback');
    expect(missingState.status).toBe(400);
    expect(extractPopupPayload(missingState.text)).toMatchObject({ status: 'ERROR' });

    const tamperedState = await request(app).get('/api/auth/google/callback?state=bad.state&code=123');
    expect(tamperedState.status).toBe(400);
    expect(extractPopupPayload(tamperedState.text)).toMatchObject({ status: 'ERROR' });

    const urlRes = await request(app).get('/api/auth/google/url?intent=login');
    expect(urlRes.status).toBe(200);
    const state = new URL(urlRes.body.url as string).searchParams.get('state')!;

    const denied = await request(app).get(`/api/auth/google/callback?state=${encodeURIComponent(state)}&error=access_denied`);
    expect(denied.status).toBe(200);
    expect(extractPopupPayload(denied.text)).toMatchObject({
      status: 'ERROR',
      message: expect.stringContaining('annulée'),
    });

    const missingCode = await request(app).get(`/api/auth/google/callback?state=${encodeURIComponent(state)}`);
    expect(missingCode.status).toBe(200);
    expect(extractPopupPayload(missingCode.text)).toMatchObject({ status: 'ERROR' });
  });

  it('runs complete mocked Google signup -> password setup -> first login validation -> subsequent Google & password login', async () => {
    const { app, store } = await createTestApp();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    const mockGoogleUser = (email: string, verified = true) => {
      fetchMock
        .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'mock-access-tok' }), { status: 200 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              sub: 'google-sub-789',
              email,
              email_verified: verified,
              name: 'Koto Razan',
            }),
            { status: 200 },
          ),
        );
    };

    // 1. Attempting login via Google with an unlinked email returns ACCOUNT_NOT_FOUND + setupToken, no session cookie
    const loginUrlRes = await request(app).get('/api/auth/google/url?intent=login');
    expect(loginUrlRes.status).toBe(200);
    const loginState = new URL(loginUrlRes.body.url as string).searchParams.get('state')!;

    mockGoogleUser('Koto.Razan@Gmail.com', true);
    const loginAttemptCb = await request(app).get(
      `/api/auth/google/callback?state=${encodeURIComponent(loginState)}&code=google-code-1`,
    );
    expect(loginAttemptCb.status).toBe(200);
    expect(loginAttemptCb.headers['set-cookie']).toBeUndefined();
    const notFoundPayload = extractPopupPayload(loginAttemptCb.text);
    expect(notFoundPayload.status).toBe('ACCOUNT_NOT_FOUND');
    expect(notFoundPayload.email).toBe('koto.razan@gmail.com');

    // 2. Unverified Google email must fail cleanly with ERROR
    const regUrlRes = await request(app).get('/api/auth/google/url?intent=register');
    const regState = new URL(regUrlRes.body.url as string).searchParams.get('state')!;
    mockGoogleUser('koto.razan@gmail.com', false);
    const unverifiedCb = await request(app).get(
      `/api/auth/google/callback?state=${encodeURIComponent(regState)}&code=google-code-unverified`,
    );
    expect(extractPopupPayload(unverifiedCb.text)).toMatchObject({ status: 'ERROR' });

    // 3. Valid Google register flow returns NEEDS_PASSWORD_SETUP
    const regUrlRes2 = await request(app).get('/api/auth/google/url?intent=register');
    const regState2 = new URL(regUrlRes2.body.url as string).searchParams.get('state')!;
    mockGoogleUser('koto.razan@gmail.com', true);
    const regCb = await request(app).get(
      `/api/auth/google/callback?state=${encodeURIComponent(regState2)}&code=google-code-2`,
    );
    const setupPayload = extractPopupPayload(regCb.text);
    expect(setupPayload.status).toBe('NEEDS_PASSWORD_SETUP');
    const setupToken = String(setupPayload.setupToken);

    // 4. Reject invalid password setup payloads (weak password, tampered token, missing consent)
    const weakPwRes = await request(app).post('/api/auth/google/setup-password').send({
      setupToken,
      password: 'short',
      confirmationMotDePasse: 'short',
      classeId: 'cls-college-3e',
      nomComplet: 'Koto Razan',
      consentementMineur: true,
    });
    expect(weakPwRes.status).toBe(400);

    const tamperedTokenRes = await request(app).post('/api/auth/google/setup-password').send({
      setupToken: `${setupToken}bad`,
      password: 'MotDePasseSecurise!2026',
      confirmationMotDePasse: 'MotDePasseSecurise!2026',
      classeId: 'cls-college-3e',
      nomComplet: 'Koto Razan',
      consentementMineur: true,
    });
    expect(tamperedTokenRes.status).toBe(401);

    // 5. Valid password setup creates pending account (no session cookie yet)
    const setupRes = await request(app).post('/api/auth/google/setup-password').send({
      setupToken,
      password: 'MotDePasseSecurise!2026',
      confirmationMotDePasse: 'MotDePasseSecurise!2026',
      classeId: 'cls-college-3e',
      nomComplet: 'Koto Razan',
      consentementMineur: true,
    });
    expect(setupRes.status).toBe(201);
    expect(setupRes.headers['set-cookie']).toBeUndefined();
    expect(setupRes.body.status).toBe('PENDING_FIRST_LOGIN');

    const storedAfterSetup = (await store.read()).users.find((u) => u.emailFoyer === 'koto.razan@gmail.com');
    expect(storedAfterSetup?.passwordHash).not.toBe('MotDePasseSecurise!2026');
    expect(storedAfterSetup?.statut).toBe('EN_ATTENTE');

    // 6. Wrong password before validation returns 401
    const wrongPwRes = await request(app).post('/api/auth/login').send({
      identifiant: 'koto.razan@gmail.com',
      password: 'WrongPassword12345',
    });
    expect(wrongPwRes.status).toBe(401);

    // 7. First email+password login validates the account and sets HttpOnly session cookie
    const firstLoginRes = await request(app).post('/api/auth/login').send({
      identifiant: 'koto.razan@gmail.com',
      password: 'MotDePasseSecurise!2026',
    });
    expect(firstLoginRes.status).toBe(200);
    expect(firstLoginRes.body.accountJustValidated).toBe(true);
    expect(firstLoginRes.body.user.statut).toBe('VALIDE');
    expect(firstLoginRes.body.user.passwordHash).toBeUndefined();
    const cookies = firstLoginRes.headers['set-cookie'] as unknown as string[];
    expect(cookies[0]).toContain('teachme_session=');
    expect(cookies[0]).toContain('HttpOnly');

    // 8. /api/auth/me works with session cookie and logout clears it
    const meRes = await request(app).get('/api/auth/me').set('Cookie', cookies[0]!);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.emailFoyer).toBe('koto.razan@gmail.com');

    // 9. Subsequent Google login succeeds immediately with SIGNED_IN and sets session cookie
    const secondGoogleUrl = await request(app).get('/api/auth/google/url?intent=login');
    const secondState = new URL(secondGoogleUrl.body.url as string).searchParams.get('state')!;
    mockGoogleUser('koto.razan@gmail.com', true);
    const secondGoogleCb = await request(app).get(
      `/api/auth/google/callback?state=${encodeURIComponent(secondState)}&code=google-code-3`,
    );
    expect(extractPopupPayload(secondGoogleCb.text)).toMatchObject({ status: 'SIGNED_IN' });
    expect((secondGoogleCb.headers['set-cookie'] as unknown as string[])[0]).toContain('teachme_session=');

    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect((logoutRes.headers['set-cookie'] as unknown as string[])[0]).toContain('teachme_session=;');
  });

  it('rejects invalid login input types with 400, unknown emails with ACCOUNT_NOT_FOUND, and suspended users with 403', async () => {
    const { app } = await createTestApp();

    const invalidTypes = await request(app).post('/api/auth/login').send({
      identifiant: 12345,
      password: null,
    });
    expect(invalidTypes.status).toBe(400);

    const unknownRes = await request(app).post('/api/auth/login').send({
      identifiant: 'nobody@teachme.test',
      password: 'MotDePasseTest!2026',
    });
    expect(unknownRes.status).toBe(401);
    expect(unknownRes.body.code).toBe('ACCOUNT_NOT_FOUND');

    const suspendedRes = await request(app).post('/api/auth/login').send({
      identifiant: 'suspended-user@teachme.test',
      password: 'MotDePasseTest!2026',
    });
    expect(suspendedRes.status).toBe(403);
  });
});
