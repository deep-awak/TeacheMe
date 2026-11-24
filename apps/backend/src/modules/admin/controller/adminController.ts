import { AccountStatusSchema, CreateAssessmentSchema, CreateAdminPublicationSchema, CreateBeneficiarySchema, CreateClassSchema } from '@teachme/shared';
import { z } from 'zod';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

export function createAdminController(context: ApiControllerContext) {
  const { service, emailService, parseOrThrow, demoMode, emailVerificationEnabled } = context;
  const controller = {
    getDemoOverview: async (req, res) => {
      const overview = await service.getDemoOverview(req.userId ?? '');
      res.json({ ...overview, enabled: demoMode && overview.enabled });
    },
    launchDemoSession: async (req, res) => {
      const session = await service.launchDemoSession(req.userId ?? '', String(req.params.id));
      res.json({ session });
    },
    closeDemoElection: async (req, res) => {
      const election = await service.closeDemoElection(req.userId ?? '', String(req.params.id));
      res.json({ election });
    },
    listUsers: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        search: z.string().trim().max(100).optional(),
        statut: AccountStatusSchema.optional(),
      }), req.query);
      const users = await service.listUsersForAdmin(req.userId ?? '', query);
      res.json({ users });
    },
    listEventProposals: async (req, res) => {
      const proposals = await service.listEventProposals(req.userId ?? '');
      res.json({ proposals });
    },
    listPublications: async (req, res) => {
      const publications = await service.listAdminPublications(req.userId ?? '');
      res.json({ publications });
    },
    createPublication: async (req, res) => {
      const input = parseOrThrow(CreateAdminPublicationSchema, req.body);
      const publication = await service.createAdminPublication(req.userId ?? '', input);
      res.status(201).json({ publication });
    },
    createAssessment: async (req, res) => {
      const input = parseOrThrow(CreateAssessmentSchema, req.body);
      const assessment = await service.createAssessment(req.userId ?? '', input);
      res.status(201).json({ assessment });
    },
    publishEventProposal: async (req, res) => {
      const publication = await service.publishEventProposal(req.userId ?? '', String(req.params.id));
      res.status(201).json({ publication });
    },
    setAccountStatus: async (req, res) => {
      const { statut } = parseOrThrow(z.object({ statut: AccountStatusSchema }), req.body);
      const user = await service.setAccountStatus(req.userId ?? '', String(req.params.id), statut);
      res.json({ user });
    },
    createBeneficiary: async (req, res) => {
      const input = parseOrThrow(CreateBeneficiarySchema, req.body);
      const { user, verificationCode } = await service.createBeneficiary(req.userId ?? '', input);
      if (!emailVerificationEnabled) {
        res.status(201).json({
          user,
          verificationRequired: false,
          activationCode: verificationCode,
          message: `Compte bénéficiaire créé (envoi email désactivé). Transmettez ce code d’activation à l’élève : ${verificationCode}`,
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
        message: `Compte bénéficiaire créé. Un code de vérification a été envoyé par email.${devHint}`,
        ...(demoMode && emailService.isLocalMock ? { devVerificationCode: verificationCode } : {}),
      });
    },
    createClass: async (req, res) => {
      const input = parseOrThrow(CreateClassSchema, req.body);
      const cls = await service.createClass(req.userId ?? '', input.nom, input.niveau);
      res.status(201).json({ classe: cls });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
