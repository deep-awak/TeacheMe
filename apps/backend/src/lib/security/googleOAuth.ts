import crypto from 'node:crypto';
import type { Request } from 'express';
import { ServiceUnavailableError, UnauthorizedError, ValidationError } from '@/lib/errors.js';

export type GoogleOAuthHelperDeps = {
  sessionSecret: string;
  appUrl: string;
  clientId?: string;
  clientSecret?: string;
};

type SignedTokenBase = {
  exp: number;
};

export type GoogleAuthIntent = 'login' | 'register';

export type GoogleOAuthStatePayload = SignedTokenBase & {
  redirectUri: string;
  openerOrigin: string;
  intent: GoogleAuthIntent;
  nonce: string;
};

export type GoogleSetupTokenPayload = SignedTokenBase & {
  sub: string;
  email: string;
  name: string;
  existingUserId: string | null;
};

export type VerifiedGoogleProfile = {
  sub: string;
  email: string;
  name: string;
};

export type GooglePopupMessage =
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'SIGNED_IN' }
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'NEEDS_FIRST_PASSWORD_LOGIN'; email: string }
  | {
      type: 'TEACHME_GOOGLE_AUTH';
      status: 'ACCOUNT_NOT_FOUND';
      email: string;
      name: string;
      setupToken: string;
    }
  | {
      type: 'TEACHME_GOOGLE_AUTH';
      status: 'NEEDS_PASSWORD_SETUP';
      setupToken: string;
      profile: { email: string; name: string; isExistingAccount: boolean };
    }
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'ERROR'; message: string };

function isTrustedOriginUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate);
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalHost)) {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveRequestOrigin(req: Request, fallbackAppUrl: string): string {
  const explicitOrigin = req.get('origin');
  if (explicitOrigin) {
    const valid = isTrustedOriginUrl(explicitOrigin);
    if (valid) return valid;
  }

  const referer = req.get('referer');
  if (referer) {
    const valid = isTrustedOriginUrl(referer);
    if (valid) return valid;
  }

  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  if (forwardedHost) {
    const proto = forwardedProto === 'https' ? 'https' : req.protocol || 'http';
    const valid = isTrustedOriginUrl(`${proto}://${forwardedHost}`);
    if (valid) return valid;
  }

  const host = req.get('host');
  if (host) {
    const proto = req.secure || forwardedProto === 'https' ? 'https' : 'http';
    const valid = isTrustedOriginUrl(`${proto}://${host}`);
    if (valid) return valid;
  }

  return isTrustedOriginUrl(fallbackAppUrl) ?? fallbackAppUrl.replace(/\/+$/, '');
}

export function createGoogleOAuthHelper(deps: GoogleOAuthHelperDeps) {
  const signPayload = (payload: object): string => {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', deps.sessionSecret)
      .update(`google-oauth:${encoded}`)
      .digest('base64url');
    return `${encoded}.${sig}`;
  };

  const verifyPayload = <T extends SignedTokenBase>(token: string | undefined): T | null => {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = crypto
      .createHmac('sha256', deps.sessionSecret)
      .update(`google-oauth:${encoded}`)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
      if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const assertConfigured = (): { clientId: string; clientSecret: string } => {
    if (!deps.clientId || !deps.clientSecret) {
      throw new ServiceUnavailableError(
        'La connexion Google OAuth n’est pas encore configurée sur ce serveur.',
      );
    }
    return { clientId: deps.clientId, clientSecret: deps.clientSecret };
  };

  return {
    isConfigured: Boolean(deps.clientId && deps.clientSecret),

    buildAuthorizationUrl(req: Request, intent: GoogleAuthIntent = 'login'): string {
      const { clientId } = assertConfigured();
      const openerOrigin = resolveRequestOrigin(req, deps.appUrl);
      const redirectUri = `${openerOrigin}/api/auth/google/callback`;
      const state = signPayload({
        redirectUri,
        openerOrigin,
        intent,
        nonce: crypto.randomBytes(16).toString('base64url'),
        exp: Math.floor(Date.now() / 1000) + 10 * 60,
      } satisfies GoogleOAuthStatePayload);

      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.searchParams.set('client_id', clientId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('scope', 'openid email profile');
      url.searchParams.set('prompt', 'select_account');
      url.searchParams.set('access_type', 'online');
      url.searchParams.set('state', state);
      return url.toString();
    },

    verifyState(state: string | undefined): GoogleOAuthStatePayload {
      const parsed = verifyPayload<GoogleOAuthStatePayload>(state);
      if (!parsed || !parsed.redirectUri || !parsed.openerOrigin) {
        throw new UnauthorizedError('Session d’authentification Google invalide ou expirée.');
      }
      return {
        ...parsed,
        intent: parsed.intent === 'register' ? 'register' : 'login',
      };
    },

    signSetupToken(profile: VerifiedGoogleProfile, existingUserId: string | null): string {
      return signPayload({
        sub: profile.sub,
        email: profile.email,
        name: profile.name,
        existingUserId,
        exp: Math.floor(Date.now() / 1000) + 15 * 60,
      } satisfies GoogleSetupTokenPayload);
    },

    verifySetupToken(token: string): GoogleSetupTokenPayload {
      const parsed = verifyPayload<GoogleSetupTokenPayload>(token);
      if (!parsed || !parsed.sub || !parsed.email) {
        throw new UnauthorizedError('Votre session Google a expiré. Reconnectez-vous avec Google.');
      }
      return parsed;
    },

    async exchangeCodeForProfile(code: string, redirectUri: string): Promise<VerifiedGoogleProfile> {
      const { clientId, clientSecret } = assertConfigured();
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!tokenRes.ok) {
        throw new UnauthorizedError('Impossible de vérifier l’autorisation Google.');
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        throw new UnauthorizedError('Jeton Google manquant.');
      }

      const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        signal: AbortSignal.timeout(15_000),
      });
      if (!profileRes.ok) {
        throw new UnauthorizedError('Impossible de récupérer le profil Google.');
      }
      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
      };
      if (!profile.sub || !profile.email || profile.email_verified !== true) {
        throw new ValidationError('Votre adresse email Google doit être vérifiée pour continuer.');
      }
      const normalizedEmail = profile.email.trim().toLowerCase();
      const fallbackName = normalizedEmail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Membre TeachMe';
      return {
        sub: profile.sub,
        email: normalizedEmail,
        name: (profile.name ?? fallbackName).trim().slice(0, 80),
      };
    },

    renderPopupHtml(targetOrigin: string, message: GooglePopupMessage): string {
      const serializedMessage = JSON.stringify(message)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026');
      const serializedOrigin = JSON.stringify(targetOrigin);
      return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Connexion Google — TeachMe</title>
    <style>
      body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #faf9f7; color: #1e2430; }
      p { font-size: 14px; text-align: center; padding: 24px; }
    </style>
  </head>
  <body>
    <p>Authentification terminée. Cette fenêtre va se fermer automatiquement…</p>
    <script>
      (function () {
        var payload = ${serializedMessage};
        var targetOrigin = ${serializedOrigin};
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(payload, targetOrigin);
          }
        } catch (e) {}
        try {
          window.close();
        } catch (e) {}
      })();
    </script>
  </body>
</html>`;
    },
  };
}

export type GoogleOAuthHelper = ReturnType<typeof createGoogleOAuthHelper>;
