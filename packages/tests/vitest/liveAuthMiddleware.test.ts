import { describe, expect, it, vi } from 'vitest';
import { createLiveAuthenticationController } from '@/modules/live/controller/liveAuthenticationController.js';
import { createTestApp } from './testAppHarness.js';

describe('Socket.IO live authentication middleware', () => {
  it('rejects missing tokens, expired tokens, corrupted cookies, and unvalidated accounts', async () => {
    const { store, tokenService } = await createTestApp();
    const middleware = createLiveAuthenticationController({ store, tokenService });

    const runMiddleware = (cookieHeader?: string, authToken?: string) =>
      new Promise<{ err?: Error; socketData: Record<string, unknown> }>((resolve) => {
        const socket = {
          handshake: {
            headers: cookieHeader ? { cookie: cookieHeader } : {},
            auth: authToken ? { token: authToken } : {},
          },
          data: {},
        } as never;
        const next = vi.fn((err?: Error) => {
          resolve({ err, socketData: (socket as { data: Record<string, unknown> }).data });
        });
        void middleware(socket, next);
      });

    const missing = await runMiddleware();
    expect(missing.err).toBeInstanceOf(Error);
    expect(missing.err?.message).toContain('Authentification');

    const malformedCookie = await runMiddleware('teachme_session=%E0%A4%A');
    expect(malformedCookie.err).toBeInstanceOf(Error);

    const expiredToken = tokenService.sign('student-one', -10);
    const expired = await runMiddleware(`teachme_session=${expiredToken}`);
    expect(expired.err).toBeInstanceOf(Error);

    const suspendedToken = tokenService.sign('suspended-user', 60);
    const suspended = await runMiddleware(`teachme_session=${suspendedToken}`);
    expect(suspended.err).toBeInstanceOf(Error);
    expect(suspended.err?.message).toContain('non validé');
  });

  it('authenticates a validated user and populates socket.data', async () => {
    const { store, tokenService } = await createTestApp();
    const middleware = createLiveAuthenticationController({ store, tokenService });
    const validToken = tokenService.sign('student-one', 60);

    const result = await new Promise<{ err?: Error; socketData: Record<string, unknown> }>((resolve) => {
      const socket = {
        handshake: { headers: { cookie: `teachme_session=${validToken}` }, auth: {} },
        data: {},
      } as never;
      void middleware(socket, (err?: Error) => {
        resolve({ err, socketData: (socket as { data: Record<string, unknown> }).data });
      });
    });

    expect(result.err).toBeUndefined();
    expect(result.socketData).toMatchObject({
      userId: 'student-one',
      identifiant: 'student-one',
      role: 'ETUDIANT_EXTERNE',
    });
  });
});
