import { LoginSchema, RegisterSchema, ResendVerificationSchema, VerifyEmailSchema } from '@teachme/shared';
import { UnauthorizedError } from '@/lib/errors.js';
import type { ApiControllerContext, ApiController } from '@/types/apiRouteContext.js';

export function createAuthController(context: ApiControllerContext) {
  const { service, emailService, parseOrThrow, setSessionCookie, isProduction, demoMode, emailVerificationEnabled } = context;
  const controller = {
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
          message: 'La vérification par email est désactivée. Connectez-vous directement avec votre identifiant.',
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
      const user = await service.login(input);
      setSessionCookie(req, res, user.id);
      res.json({ user });
    },
    logout: async (req, res) => {
      const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || isProduction;
      res.clearCookie('teachme_session', {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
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
