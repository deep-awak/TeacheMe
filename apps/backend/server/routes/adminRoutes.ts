import { z } from 'zod';
import { AccountStatusSchema, CreateAssessmentSchema, CreateClassSchema, CreateAdminPublicationSchema, CreateBeneficiarySchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerAdminRoutes(context: ApiRouteContext): void {
  const { router, service, emailService, requireAuth, parseOrThrow, wrap, emailLimiter, communityWriteLimiter, demoMode } = context;

  // Admin routes
  router.get(
    '/admin/demo',
    requireAuth,
    wrap(async (req, res) => {
      const overview = await service.getDemoOverview(req.userId ?? '');
      res.json({ ...overview, enabled: demoMode && overview.enabled });
    }),
  );

  router.post(
    '/admin/demo/sessions/:id/launch',
    requireAuth,
    wrap(async (req, res) => {
      const session = await service.launchDemoSession(req.userId ?? '', String(req.params.id));
      res.json({ session });
    }),
  );

  router.post(
    '/admin/demo/elections/:id/close',
    requireAuth,
    wrap(async (req, res) => {
      const election = await service.closeDemoElection(req.userId ?? '', String(req.params.id));
      res.json({ election });
    }),
  );

  router.get(
    '/admin/users',
    requireAuth,
    wrap(async (req, res) => {
      const users = await service.listUsersForAdmin(req.userId ?? '');
      res.json({ users });
    }),
  );

  router.get(
    '/admin/event-proposals',
    requireAuth,
    wrap(async (req, res) => {
      const proposals = await service.listEventProposals(req.userId ?? '');
      res.json({ proposals });
    }),
  );

  router.get(
    '/admin/publications',
    requireAuth,
    wrap(async (req, res) => {
      const publications = await service.listAdminPublications(req.userId ?? '');
      res.json({ publications });
    }),
  );

  router.post(
    '/admin/publications',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateAdminPublicationSchema, req.body);
      const publication = await service.createAdminPublication(req.userId ?? '', input);
      res.status(201).json({ publication });
    }),
  );

  router.post(
    '/admin/assessments',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateAssessmentSchema, req.body);
      const assessment = await service.createAssessment(req.userId ?? '', input);
      res.status(201).json({ assessment });
    }),
  );

  router.post(
    '/admin/event-proposals/:id/publish',
    requireAuth,
    wrap(async (req, res) => {
      const publication = await service.publishEventProposal(req.userId ?? '', String(req.params.id));
      res.status(201).json({ publication });
    }),
  );

  router.patch(
    '/admin/users/:id/status',
    requireAuth,
    wrap(async (req, res) => {
      const { statut } = parseOrThrow(z.object({ statut: AccountStatusSchema }), req.body);
      const user = await service.setAccountStatus(req.userId ?? '', String(req.params.id), statut);
      res.json({ user });
    }),
  );

  router.post(
    '/admin/beneficiaries',
    requireAuth,
    emailLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateBeneficiarySchema, req.body);
      const { user, verificationCode } = await service.createBeneficiary(req.userId ?? '', input);
      await emailService.sendVerification({
        email: user.emailFoyer,
        name: user.nomComplet,
        code: verificationCode,
      });
      res.status(201).json({ user, message: 'Compte bénéficiaire créé. Un code de vérification a été envoyé par email.' });
    }),
  );

  router.post(
    '/admin/classes',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateClassSchema, req.body);
      const cls = await service.createClass(req.userId ?? '', input.nom, input.niveau);
      res.status(201).json({ classe: cls });
    }),
  );

}
