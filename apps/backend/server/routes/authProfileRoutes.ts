import { UnauthorizedError } from '../errors.js';
import { LoginSchema, RegisterSchema, ResendVerificationSchema, UpdateProfileSchema, VerifyEmailSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerAuthProfileRoutes(context: ApiRouteContext): void {
  const { router, service, emailService, requireAuth, parseOrThrow, wrap, setSessionCookie, registrationLimiter, authLimiter, emailLimiter, isProduction } = context;

  // Auth routes
  router.post(
    '/auth/register',
    registrationLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(RegisterSchema, req.body);
      const { user, verificationCode } = await service.register(input);
      await emailService.sendVerification({
        email: user.emailFoyer,
        name: user.nomComplet,
        code: verificationCode,
      });
      res.status(201).json({ user, message: 'Compte créé. Saisissez le code envoyé par email pour l’activer.' });
    }),
  );

  router.post(
    '/auth/verify-email',
    emailLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(VerifyEmailSchema, req.body);
      const user = await service.verifyEmail(input.email, input.code, input.password);
      setSessionCookie(req, res, user.id);
      res.json({ user });
    }),
  );

  router.post(
    '/auth/resend-verification',
    emailLimiter,
    wrap(async (req, res) => {
      const { email } = parseOrThrow(ResendVerificationSchema, req.body);
      const recipient = await service.prepareVerificationResend(email);
      if (recipient) await emailService.sendVerification(recipient);
      res.json({ message: 'Si un compte non vérifié correspond à cette adresse, un email vient d’être envoyé.' });
    }),
  );

  router.post(
    '/auth/login',
    authLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(LoginSchema, req.body);
      const user = await service.login(input);
      setSessionCookie(req, res, user.id);
      res.json({ user });
    }),
  );

  router.post('/auth/logout', (req, res) => {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || isProduction;
    res.clearCookie('teachme_session', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
    });
    res.json({ ok: true });
  });

  router.get(
    '/auth/me',
    requireAuth,
    wrap(async (req, res) => {
      const user = await service.getUserById(req.userId ?? '');
      if (!user) throw new UnauthorizedError('Session expirée.');
      res.json({ user });
    }),
  );

  router.put(
    '/profile',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(UpdateProfileSchema, req.body);
      const user = await service.updateProfile(req.userId ?? '', input);
      res.json({ user });
    }),
  );

  router.get(
    '/profile/learning',
    requireAuth,
    wrap(async (req, res) => {
      const learning = await service.getProfileLearning(req.userId ?? '');
      res.json({ learning });
    }),
  );

}
