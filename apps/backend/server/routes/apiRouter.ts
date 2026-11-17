import express, { type NextFunction, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { AppError, ConflictError, UnauthorizedError, ValidationError } from '../errors.js';
import type { RegistrationEmailService } from '../services/emailService.js';
import type { SessionTokenService } from '../security/sessionToken.js';
import type { TeachMeService } from '../services/teachmeService.js';
import {
  AccountStatusSchema,
  CreateClassSchema,
  CreateCommunityCommentSchema,
  CreateCommunityPostSchema,
  CreateAdminPublicationSchema,
  CreateDelegateVoteSchema,
  CreateCourseSchema,
  CreateEventProposalSchema,
  CreateFeedbackSchema,
  CreateLibraryFolderSchema,
  CreateSessionSchema,
  DepositBulletinSchema,
  LoginSchema,
  MoveLibraryResourceSchema,
  CreateBeneficiarySchema,
  RegisterSchema,
  ResendVerificationSchema,
  ShareResourceSchema,
  UpdateProfileSchema,
  VerifyEmailSchema,
} from '../../../frontend/src/shared/schemas.js';

type AuthedRequest = Request & { userId?: string };

export function createApiRouter(deps: {
  service: TeachMeService;
  emailService: RegistrationEmailService;
  tokenService: SessionTokenService;
  maxUploadBytes: number;
  isProduction: boolean;
  demoMode: boolean;
}) {
  const { service, emailService, tokenService, maxUploadBytes, isProduction, demoMode } = deps;
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxUploadBytes },
  });
  const registrationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const emailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const eventProposalLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const communityWriteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 80,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const setSessionCookie = (req: Request, res: Response, userId: string) => {
    const token = tokenService.sign(userId);
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || isProduction;
    res.cookie('teachme_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  };

  const requireAuth = (req: AuthedRequest, _res: Response, next: NextFunction) => {
    const token = req.cookies?.teachme_session as string | undefined;
    const payload = tokenService.verify(token);
    if (!payload) {
      next(new UnauthorizedError('Authentification requise.'));
      return;
    }
    req.userId = payload.userId;
    next();
  };

  const parseOrThrow = <T>(schema: z.ZodType<T>, raw: unknown): T => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new ValidationError(firstIssue?.message ?? 'Données fournies invalides.');
    }
    return parsed.data;
  };

  const wrap =
    (handler: (req: AuthedRequest, res: Response) => Promise<void>) =>
    (req: AuthedRequest, res: Response, next: NextFunction) => {
      handler(req, res).catch(next);
    };

  router.get('/sante', (_req, res) => {
    res.json({ ok: true, service: 'teachme-api' });
  });

  // Public list of classes for registration form
  router.get(
    '/classes',
    wrap(async (_req, res) => {
      const classes = await service.listClasses();
      res.json({ classes });
    }),
  );

  router.post(
    '/events/proposals',
    eventProposalLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateEventProposalSchema, req.body);
      const proposal = await service.createEventProposal(input);
      res.status(201).json({ proposal });
    }),
  );

  router.get(
    '/community',
    requireAuth,
    wrap(async (req, res) => {
      const community = await service.getClassCommunity(req.userId ?? '');
      res.json({ community });
    }),
  );

  router.post(
    '/community/groups/:id/posts',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCommunityPostSchema, req.body);
      await service.createCommunityPost(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    }),
  );

  router.post(
    '/community/posts/:id/comments',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCommunityCommentSchema, req.body);
      await service.createCommunityComment(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    }),
  );

  router.post(
    '/community/posts/:id/like',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const liked = await service.toggleCommunityPostLike(req.userId ?? '', String(req.params.id));
      res.json({ liked });
    }),
  );

  router.post(
    '/community/elections/:id/votes',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const { candidateId } = parseOrThrow(CreateDelegateVoteSchema, req.body);
      const result = await service.castDelegateVote(req.userId ?? '', String(req.params.id), candidateId);
      res.json(result);
    }),
  );

  router.post(
    '/community/publications/:id/answer',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const { optionIndex } = parseOrThrow(
        z.object({ optionIndex: z.number().int().min(0).max(5) }),
        req.body,
      );
      const publication = await service.answerGlobalQuiz(
        req.userId ?? '',
        String(req.params.id),
        optionIndex,
      );
      res.json({ publication });
    }),
  );

  router.post(
    '/community/publications/:id/participate',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const publication = await service.participateInEvent(req.userId ?? '', String(req.params.id));
      res.json({ publication });
    }),
  );

  // Auth routes
  router.post(
    '/auth/register',
    registrationLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(RegisterSchema, req.body);
      const user = await service.register(input);
      setSessionCookie(req, res, user.id);
      res.status(201).json({ user, message: 'Compte créé et activé. Bienvenue sur TeachMe !' });
    }),
  );

  router.post(
    '/auth/verify-email',
    emailLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(VerifyEmailSchema, req.body);
      const user = await service.verifyEmail(input.token, input.password);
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
      const { user, verificationToken } = await service.createBeneficiary(req.userId ?? '', input);
      await emailService.sendVerification({
        email: user.emailFoyer,
        name: user.nomComplet,
        token: verificationToken,
      });
      res.status(201).json({ user, message: 'Compte bénéficiaire créé. Un email de vérification a été envoyé.' });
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

  // Courses
  router.get(
    '/courses/public',
    wrap(async (_req, res) => {
      const courses = await service.listPublicCourses();
      res.json({ courses });
    }),
  );

  router.get(
    '/courses',
    requireAuth,
    wrap(async (req, res) => {
      const classId = typeof req.query.classeId === 'string' ? req.query.classeId : undefined;
      const courses = await service.listCourses(req.userId ?? '', classId);
      res.json({ courses });
    }),
  );

  router.post(
    '/courses',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCourseSchema, req.body);
      const course = await service.createCourse(req.userId ?? '', input);
      res.status(201).json({ course });
    }),
  );

  // Library
  router.get(
    '/library',
    requireAuth,
    wrap(async (req, res) => {
      const data = await service.listResources(req.userId ?? '');
      res.json(data);
    }),
  );

  router.post(
    '/library/folders',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateLibraryFolderSchema, req.body);
      const folder = await service.createLibraryFolder(req.userId ?? '', input);
      res.status(201).json({ folder });
    }),
  );

  router.patch(
    '/library/:id/folder',
    requireAuth,
    wrap(async (req, res) => {
      const { folderId } = parseOrThrow(MoveLibraryResourceSchema, req.body);
      await service.moveResourceToFolder(req.userId ?? '', String(req.params.id), folderId);
      res.json({ ok: true });
    }),
  );

  router.post(
    '/library',
    requireAuth,
    upload.single('file'),
    wrap(async (req, res) => {
      const meta = parseOrThrow(
        z.object({
          titre: z.string().trim().min(2, 'Titre requis').max(120),
          matiere: z.string().trim().min(2, 'Matière requise').max(60),
          courseId: z.string().optional().nullable(),
          folderId: z.string().optional().nullable(),
        }),
        req.body,
      );

      let buffer: Buffer;
      let originalName: string;
      let mimeType: string;

      if (req.file) {
        buffer = req.file.buffer;
        originalName = req.file.originalname;
        mimeType = req.file.mimetype;
      } else if (typeof req.body.noteContent === 'string' && req.body.noteContent.trim().length > 0) {
        buffer = Buffer.from(req.body.noteContent.trim(), 'utf8');
        originalName = `${meta.titre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
        mimeType = 'text/plain';
      } else {
        throw new ValidationError('Veuillez joindre un fichier (PDF, Office, Vidéo) ou saisir une note.');
      }

      const resource = await service.uploadResource(req.userId ?? '', {
        titre: meta.titre,
        matiere: meta.matiere,
        courseId: meta.courseId ? meta.courseId : null,
        folderId: meta.folderId ? meta.folderId : null,
        originalName,
        mimeType,
        buffer,
      });
      res.status(201).json({ resource });
    }),
  );

  router.post(
    '/library/:id/share',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(ShareResourceSchema, req.body);
      const resource = await service.shareResource(
        req.userId ?? '',
        String(req.params.id),
        input.destinataireIdentifiant,
      );
      res.json({ resource });
    }),
  );

  router.get(
    '/library/:id/download',
    requireAuth,
    wrap(async (req, res) => {
      const file = await service.downloadResource(req.userId ?? '', String(req.params.id));
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.fileName)}"`);
      res.send(file.buffer);
    }),
  );

  router.delete(
    '/library/:id',
    requireAuth,
    wrap(async (req, res) => {
      await service.deleteResource(req.userId ?? '', String(req.params.id));
      res.json({ ok: true });
    }),
  );

  // Sessions & Tirage au sort
  router.get(
    '/sessions',
    requireAuth,
    wrap(async (req, res) => {
      const sessions = await service.listSessions(req.userId ?? '');
      res.json({ sessions });
    }),
  );

  router.post(
    '/sessions',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateSessionSchema, req.body);
      const session = await service.createSession(req.userId ?? '', input);
      res.status(201).json({ session });
    }),
  );

  router.post(
    '/sessions/:id/register',
    requireAuth,
    wrap(async (req, res) => {
      const session = await service.registerForSession(req.userId ?? '', String(req.params.id));
      res.json({ session });
    }),
  );

  router.post(
    '/sessions/:id/draw',
    requireAuth,
    wrap(async (req, res) => {
      const session = await service.drawParticipants(req.userId ?? '', String(req.params.id));
      res.json({ session });
    }),
  );

  router.patch(
    '/sessions/:id/status',
    requireAuth,
    wrap(async (req, res) => {
      const { statut } = parseOrThrow(
        z.object({ statut: z.literal('ANNULEE') }),
        req.body,
      );
      const session = await service.updateSessionStatus(req.userId ?? '', String(req.params.id), statut);
      res.json({ session });
    }),
  );

  // Feedback
  router.get(
    '/sessions/:id/feedback',
    requireAuth,
    wrap(async (req, res) => {
      const feedbacks = await service.listFeedbacksForSession(req.userId ?? '', String(req.params.id));
      res.json({ feedbacks });
    }),
  );

  router.post(
    '/sessions/:id/feedback',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateFeedbackSchema, req.body);
      const feedback = await service.submitFeedback(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ feedback });
    }),
  );

  // Bulletins chiffrés AES-256-GCM
  router.get(
    '/bulletins',
    requireAuth,
    wrap(async (req, res) => {
      const bulletins = await service.listBulletinSummaries(req.userId ?? '');
      res.json({ bulletins });
    }),
  );

  router.post(
    '/bulletins',
    requireAuth,
    upload.single('attachment'),
    wrap(async (req, res) => {
      const normalizedBody = {
        ...req.body,
        redoublement: req.body.redoublement === 'true' || req.body.redoublement === true,
        consentementChiffrement:
          req.body.consentementChiffrement === 'true' || req.body.consentementChiffrement === true,
        consentementProfil:
          req.body.consentementProfil === 'true' || req.body.consentementProfil === true,
      };
      const input = parseOrThrow(DepositBulletinSchema, normalizedBody);
      const attachment = req.file
        ? { originalName: req.file.originalname, buffer: req.file.buffer }
        : undefined;
      const bulletin = await service.depositBulletin(req.userId ?? '', input, attachment);
      res.status(201).json({ bulletin });
    }),
  );

  router.post(
    '/bulletins/:id/decrypt',
    requireAuth,
    wrap(async (req, res) => {
      const bulletin = await service.decryptBulletinAsSuperadmin(req.userId ?? '', String(req.params.id));
      res.json({ bulletin });
    }),
  );

  router.get(
    '/bulletins/audits',
    requireAuth,
    wrap(async (req, res) => {
      const audits = await service.listBulletinAudits(req.userId ?? '');
      res.json({ audits });
    }),
  );

  // Centralized error handler
  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.httpStatus).json({ code: err.code, message: err.message });
      return;
    }
    if (err instanceof multer.MulterError) {
      res.status(400).json({ code: 'UPLOAD_ERROR', message: 'Fichier trop volumineux ou transfert invalide.' });
      return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const conflict = new ConflictError('Cet identifiant ou cette adresse email est déjà associé à un compte.');
      res.status(conflict.httpStatus).json({ code: conflict.code, message: conflict.message });
      return;
    }
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  });

  return router;
}
