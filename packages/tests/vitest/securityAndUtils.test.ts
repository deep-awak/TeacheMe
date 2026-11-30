import path from 'node:path';
import type { Request } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ServiceUnavailableError,
  UnauthorizedError,
  ValidationError,
} from '@/lib/errors.js';
import { createAesGcmEncryption, createPasswordHasher } from '@/lib/security/crypto.js';
import { createGoogleOAuthHelper, resolveRequestOrigin } from '@/lib/security/googleOAuth.js';
import { createSessionTokenService } from '@/lib/security/sessionToken.js';
import { resolveLocalPublicMediaFile } from '@/lib/storage/localPublicMediaStorage.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';
import { parseCookies } from '@/utils/parseCookies.js';
import { parseOrThrow } from '@/validators/parseOrThrow.js';
import { TEST_AES_KEY_BASE64, TEST_SESSION_SECRET } from './testAppHarness.js';

describe('Security utilities, crypto, tokens & validators (strict edge cases)', () => {
  it('parseOrThrow rejects null, undefined, and invalid schema types with ValidationError (400)', () => {
    const schema = z.object({ title: z.string().trim().min(3, 'Titre trop court') });

    expect(() => parseOrThrow(schema, undefined)).toThrowError(ValidationError);
    expect(() => parseOrThrow(schema, null)).toThrowError(ValidationError);
    expect(() => parseOrThrow(schema, { title: 123 })).toThrowError(ValidationError);
    expect(() => parseOrThrow(schema, { title: 'ab' })).toThrowError('Titre trop court');
    expect(parseOrThrow(schema, { title: '  Mathématiques  ' })).toEqual({ title: 'Mathématiques' });
  });

  it('parseCookies handles missing headers, encoded cookies, and malformed percent-encoding without crashing', () => {
    expect(parseCookies(undefined)).toEqual({});
    expect(parseCookies('')).toEqual({});
    expect(parseCookies('teachme_session=abc%3D123; theme=light; invalidchunk')).toEqual({
      teachme_session: 'abc=123',
      theme: 'light',
    });
    expect(() => parseCookies('corrupt=%E0%A4%A; safe=ok')).not.toThrow();
    expect(parseCookies('corrupt=%E0%A4%A; safe=ok')).toEqual({
      corrupt: '%E0%A4%A',
      safe: 'ok',
    });
  });

  it('paginateByCreatedAt rejects malformed cursors with ValidationError and paginates empty/normal datasets', () => {
    const items = [
      { id: '1', createdAt: '2026-01-01T10:00:00.000Z' },
      { id: '2', createdAt: '2026-01-02T10:00:00.000Z' },
      { id: '3', createdAt: '2026-01-03T10:00:00.000Z' },
      { id: '4', createdAt: '2026-01-04T10:00:00.000Z' },
    ];
    expect(() => paginateByCreatedAt(items, { cursor: 'not-valid-base64!!!', limit: 2 })).toThrowError(
      ValidationError,
    );
    expect(paginateByCreatedAt([], { limit: 10 })).toEqual({
      items: [],
      nextCursor: null,
      hasMore: false,
      totalCount: 0,
    });
    const page1 = paginateByCreatedAt(items, { limit: 2 });
    expect(page1.items.map((item) => item.id)).toEqual(['4', '3']);
    expect(page1.hasMore).toBe(true);
    expect(page1.nextCursor).toBeTruthy();
    const page2 = paginateByCreatedAt(items, { cursor: page1.nextCursor!, limit: 2 });
    expect(page2.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(page2.hasMore).toBe(false);
    expect(page2.nextCursor).toBeNull();
  });

  it('PasswordHasher hashes with scrypt and rejects wrong or malformed hashes safely', async () => {
    const hasher = createPasswordHasher();
    const hash = await hasher.hash('MotDePasseTresRobuste!2026');

    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(await hasher.verify('MotDePasseTresRobuste!2026', hash)).toBe(true);
    expect(await hasher.verify('MauvaisMotDePasse', hash)).toBe(false);
    expect(await hasher.verify('anything', 'plaintext-hash')).toBe(false);
    expect(await hasher.verify('anything', 'scrypt$onlytwo')).toBe(false);
    expect(await hasher.verify('anything', 'scrypt$salt$not-hex-zzz')).toBe(false);
  });

  it('AesGcmEncryption rejects invalid keys and tampered ciphertexts', () => {
    expect(() => createAesGcmEncryption(Buffer.from('short-key').toString('base64'))).toThrow();

    const enc = createAesGcmEncryption(TEST_AES_KEY_BASE64);
    const { payload, fingerprint } = enc.encrypt('Bulletin confidentiel 17/20');
    expect(fingerprint).toHaveLength(12);
    expect(enc.decrypt(payload)).toBe('Bulletin confidentiel 17/20');

    const parts = payload.split('.');
    const tamperedCipher = `${parts[0]}.${parts[1]}.${parts[2]}.${Buffer.from('tampered').toString('base64')}`;
    expect(() => enc.decrypt(tamperedCipher)).toThrow();
    expect(() => enc.decrypt('v2.abc.def.ghi')).toThrow();
    expect(() => enc.decrypt('v1.only.two')).toThrow();
  });

  it('SessionTokenService rejects expired, tampered, and malformed tokens', () => {
    const tokens = createSessionTokenService(TEST_SESSION_SECRET);
    const valid = tokens.sign('usr-123', 60);
    expect(tokens.verify(valid)?.userId).toBe('usr-123');

    const expired = tokens.sign('usr-123', -5);
    expect(tokens.verify(expired)).toBeNull();
    expect(tokens.verify(`${valid}x`)).toBeNull();
    expect(tokens.verify('not-a-token')).toBeNull();
    expect(tokens.verify(undefined)).toBeNull();
    expect(tokens.verify('.missing-body')).toBeNull();
  });

  it('GoogleOAuthHelper enforces config, signed state/setup tokens, XSS escaping, and mocked fetch checks', async () => {
    const unconfigured = createGoogleOAuthHelper({
      sessionSecret: TEST_SESSION_SECRET,
      appUrl: 'https://teachme.example.test',
    });
    expect(() => unconfigured.buildAuthorizationUrl({ get: () => undefined } as unknown as Request)).toThrowError(
      ServiceUnavailableError,
    );

    const helper = createGoogleOAuthHelper({
      sessionSecret: TEST_SESSION_SECRET,
      appUrl: 'https://teachme.example.test',
      clientId: 'client-id',
      clientSecret: 'client-secret',
    });

    const mockReq = {
      get: (header: string) => (header === 'origin' ? 'https://app.teachme.test' : undefined),
      protocol: 'https',
      secure: true,
    } as unknown as Request;

    const authUrl = new URL(helper.buildAuthorizationUrl(mockReq, 'register'));
    const state = authUrl.searchParams.get('state') ?? undefined;
    const verifiedState = helper.verifyState(state);
    expect(verifiedState.intent).toBe('register');
    expect(verifiedState.openerOrigin).toBe('https://app.teachme.test');
    expect(verifiedState.redirectUri).toBe('https://app.teachme.test/api/auth/google/callback');

    expect(() => helper.verifyState(undefined)).toThrowError(UnauthorizedError);
    expect(() => helper.verifyState(`${state}tampered`)).toThrowError(UnauthorizedError);
    expect(() => helper.verifySetupToken('invalid.token')).toThrowError(UnauthorizedError);

    // Reject untrusted http non-localhost origin and fall back to appUrl
    const untrustedReq = {
      get: (header: string) => (header === 'origin' ? 'http://evil.example.com' : undefined),
      protocol: 'http',
      secure: false,
    } as unknown as Request;
    expect(resolveRequestOrigin(untrustedReq, 'https://teachme.example.test')).toBe(
      'https://teachme.example.test',
    );

    // Mock Google OAuth token/userinfo responses
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'gtok' }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ sub: 'sub-1', email: 'Eleve@Gmail.com', email_verified: true, name: 'Eleve' }),
          { status: 200 },
        ),
      );
    const profile = await helper.exchangeCodeForProfile('auth-code', verifiedState.redirectUri);
    expect(profile).toEqual({ sub: 'sub-1', email: 'eleve@gmail.com', name: 'Eleve' });

    // Unverified Google email must fail with ValidationError (400)
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'gtok' }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ sub: 'sub-1', email: 'eleve@gmail.com', email_verified: false }),
          { status: 200 },
        ),
      );
    await expect(helper.exchangeCodeForProfile('auth-code', verifiedState.redirectUri)).rejects.toThrowError(
      ValidationError,
    );

    // Token endpoint error must fail with UnauthorizedError (401)
    fetchMock.mockResolvedValueOnce(new Response('bad_code', { status: 400 }));
    await expect(helper.exchangeCodeForProfile('bad-code', verifiedState.redirectUri)).rejects.toThrowError(
      UnauthorizedError,
    );

    // Popup HTML escapes </script> to prevent XSS
    const html = helper.renderPopupHtml('https://app.teachme.test', {
      type: 'TEACHME_GOOGLE_AUTH',
      status: 'ERROR',
      message: '</script><script>alert(1)</script>',
    });
    expect(html).not.toContain('</script><script>');
    expect(html).toContain('\\u003c/script\\u003e');
  });

  it('resolveLocalPublicMediaFile blocks directory traversal and invalid extensions/folders', () => {
    const baseDir = '/tmp/teachme-media-root';
    expect(resolveLocalPublicMediaFile(baseDir, 'images', 'lesson.png')).toBe(
      path.resolve(baseDir, 'public-media', 'images', 'lesson.png'),
    );
    expect(resolveLocalPublicMediaFile(baseDir, '../etc', 'passwd')).toBeNull();
    expect(resolveLocalPublicMediaFile(baseDir, 'images', '../../secret.txt')).toBeNull();
    expect(resolveLocalPublicMediaFile(baseDir, 'secrets', 'lesson.png')).toBeNull();
    expect(resolveLocalPublicMediaFile(baseDir, 'images', 'bad\0file.png')).toBeNull();
  });
});
