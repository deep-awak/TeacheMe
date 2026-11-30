import {
  GooglePasswordSetupSchema,
  LoginSchema,
  RegisterSchema,
  ResendVerificationSchema,
  VerifyEmailSchema,
} from '@teachme/shared';
import { UnauthorizedError } from '@/lib/errors.js';
import type { ApiControllerContext, ApiController } from '@/types/apiRouteContext.js';

export function createAuthController(context: ApiControllerContext) {
  const {
    service,
    emailService,
    googleOAuth,
    parseOrThrow,
    setSessionCookie,
    isProduction,
    demoMode,
    emailVerificationEnabled,
  } = context;

  const controller = {
    getGoogleAuthUrl: async (req, res) => {
      const intent = req.query.intent === 'register' ? 'register' : 'login';
      const url = googleOAuth.buildAuthorizationUrl(req, intent);
      res.json({ url, configured: true });
    },

    googleCallback: async (req, res) => {
      const stateRaw = typeof req.query.state === 'string' ? req.query.state : undefined;
      let verifiedState;
      try {
        verifiedState = googleOAuth.verifyState(stateRaw);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Session Google expirée.';
        res
          .status(400)
          .type('html')
          .send(googleOAuth.renderPopupHtml('*', { type: 'TEACHME_GOOGLE_AUTH', status: 'ERROR', message }));
        return;
      }

      const sendPopup = (payload: Parameters<typeof googleOAuth.renderPopupHtml>[1]) => {
        res.type('html').send(googleOAuth.renderPopupHtml(verifiedState.openerOrigin, payload));
      };

      const oauthError = typeof req.query.error === 'string' ? req.query.error : null;
      if (oauthError) {
        sendPopup({
          type: 'TEACHME_GOOGLE_AUTH',
          status: 'ERROR',
          message: oauthError === 'access_denied'
            ? 'Autorisation Google annulée.'
            : 'Connexion Google interrompue.',
        });
        return;
      }

      const code = typeof req.query.code === 'string' ? req.query.code : '';
      if (!code) {
        sendPopup({
          type: 'TEACHME_GOOGLE_AUTH',
          status: 'ERROR',
          message: 'Code d’autorisation Google manquant.',
        });
        return;
      }

      try {
        const profile = await googleOAuth.exchangeCodeForProfile(code, verifiedState.redirectUri);
        const resolution = await service.resolveGoogleSignIn(profile, verifiedState.intent);
        if (resolution.outcome === 'SIGNED_IN') {
          setSessionCookie(req, res, resolution.user.id);
          sendPopup({ type: 'TEACHME_GOOGLE_AUTH', status: 'SIGNED_IN' });
          return;
        }
        if (resolution.outcome === 'NEEDS_FIRST_PASSWORD_LOGIN') {
          sendPopup({
            type: 'TEACHME_GOOGLE_AUTH',
            status: 'NEEDS_FIRST_PASSWORD_LOGIN',
            email: resolution.email,
          });
          return;
        }
        const setupToken = googleOAuth.signSetupToken(
          profile,
          resolution.outcome === 'NEEDS_PASSWORD_SETUP' ? resolution.existingUserId : null,
        );
        if (resolution.outcome === 'ACCOUNT_NOT_FOUND') {
          sendPopup({
            type: 'TEACHME_GOOGLE_AUTH',
            status: 'ACCOUNT_NOT_FOUND',
            email: resolution.email,
            name: resolution.name,
            setupToken,
          });
          return;
        }
        sendPopup({
          type: 'TEACHME_GOOGLE_AUTH',
          status: 'NEEDS_PASSWORD_SETUP',
          setupToken,
          profile: {
            email: resolution.email,
            name: resolution.name,
            isExistingAccount: Boolean(resolution.existingUserId),
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossible de finaliser la connexion Google.';
        sendPopup({ type: 'TEACHME_GOOGLE_AUTH', status: 'ERROR', message });
      }
    },

    setupGooglePassword: async (req, res) => {
      const input = parseOrThrow(GooglePasswordSetupSchema, req.body);
      const verified = googleOAuth.verifySetupToken(input.setupToken);
      const result = await service.completeGooglePasswordSetup(verified, {
        password: input.password,
        classeId: input.classeId,
        nomComplet: input.nomComplet,
        consentementMineur: input.consentementMineur,
      });
      res.status(201).json({
        status: 'PENDING_FIRST_LOGIN',
        email: result.email,
        message: 'Mot de passe enregistré. Connectez-vous maintenant avec votre email et ce mot de passe pour valider votre compte.',
      });
    },

    register: async (req, res) => {
      const input = parseOrThrow(RegisterSchema, req.body);
      const { user, verificationCode } = await service.register(input);
      if (!emailVerificationEnabled) {
        setSessionCookie(req, res, user.id);
        res.status(201).json({
          user,
          verificationRequired: false,
          message: 'Compte créé et activé. Bienvenue sur TeachMe !',
        });
        return;
      }
      await emailService.sendVerification({
        email: user.emailFoyer,
        name: user.nomComplet,
        code: verificationCode,
      });
      const devHint = demoMode && emailService.isLocalMock ? ` (code démo local : ${verificationCode})` : '';
      res.status(201).json({
        user,
        verificationRequired: true,
        message: `Compte créé. Saisissez le code envoyé par email pour l’activer.${devHint}`,
        ...(demoMode && emailService.isLocalMock ? { devVerificationCode: verificationCode } : {}),
      });
    },
    verifyEmail: async (req, res) => {
      const input = parseOrThrow(VerifyEmailSchema, req.body);
      const user = await service.verifyEmail(input.email, input.code, input.password);
      setSessionCookie(req, res, user.id);
      res.json({ user });
    },
    resendVerification: async (req, res) => {
      const { email } = parseOrThrow(ResendVerificationSchema, req.body);
      if (!emailVerificationEnabled) {
        res.json({
          verificationRequired: false,
          message: 'La vérification par email est désactivée. Connectez-vous directement avec votre email ou Google.',
        });
        return;
      }
      const recipient = await service.prepareVerificationResend(email);
      if (recipient) await emailService.sendVerification(recipient);
      const devHint = recipient && demoMode && emailService.isLocalMock ? ` (code démo local : ${recipient.code})` : '';
      res.json({
        verificationRequired: true,
        message: `Si un compte non vérifié correspond à cette adresse, un email vient d’être envoyé.${devHint}`,
        ...(recipient && demoMode && emailService.isLocalMock ? { devVerificationCode: recipient.code } : {}),
      });
    },
    login: async (req, res) => {
      const input = parseOrThrow(LoginSchema, req.body);
      const { user, accountJustValidated } = await service.loginWithStatus(input);
      setSessionCookie(req, res, user.id);
      res.json({ user, accountJustValidated });
    },
    logout: async (req, res) => {
      const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || isProduction;
      res.clearCookie('teachme_session', {
        httpOnly: true,
        sameSite: isHttps ? 'none' : 'lax',
        secure: isHttps,
        ...(isHttps ? { partitioned: true } : {}),
      });
      res.json({ ok: true });
    },
    getCurrentUser: async (req, res) => {
      const user = await service.getUserById(req.userId ?? '');
      if (!user) throw new UnauthorizedError('Session expirée.');
      res.json({ user });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
