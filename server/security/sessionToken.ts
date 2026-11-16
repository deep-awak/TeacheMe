import crypto from 'node:crypto';

export type SessionTokenPayload = {
  userId: string;
  exp: number;
};

export type SessionTokenService = {
  sign: (userId: string, ttlSeconds?: number) => string;
  verify: (token: string | undefined) => SessionTokenPayload | null;
};

export function createSessionTokenService(secret: string): SessionTokenService {
  const signRaw = (dataB64: string): string => {
    return crypto.createHmac('sha256', secret).update(dataB64).digest('base64url');
  };

  return {
    sign(userId: string, ttlSeconds = 60 * 60 * 24 * 7): string {
      const payload: SessionTokenPayload = {
        userId,
        exp: Math.floor(Date.now() / 1000) + ttlSeconds,
      };
      const dataB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
      const sig = signRaw(dataB64);
      return `${dataB64}.${sig}`;
    },

    verify(token: string | undefined): SessionTokenPayload | null {
      if (!token) return null;
      const parts = token.split('.');
      if (parts.length !== 2) return null;
      const [dataB64, sig] = parts;
      if (!dataB64 || !sig) return null;

      const expectedSig = signRaw(dataB64);
      const a = Buffer.from(sig, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return null;
      }

      try {
        const parsed = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8')) as SessionTokenPayload;
        if (!parsed.userId || typeof parsed.exp !== 'number') return null;
        if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
        return parsed;
      } catch {
        return null;
      }
    },
  };
}
