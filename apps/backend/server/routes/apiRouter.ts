import express, { type NextFunction, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { AppError, ConflictError, UnauthorizedError, ValidationError } from '../errors.js';
import type { RegistrationEmailService } from '../services/emailService.js';
import type { SessionTokenService } from '../security/sessionToken.js';
import type { TeachMeService } from '../services/teachmeService.js';
import { registerPublicRoutes } from './publicRoutes.js';
import { registerAuthProfileRoutes } from './authProfileRoutes.js';
import { registerAdminRoutes } from './adminRoutes.js';
import { registerCoursesRoutes } from './coursesRoutes.js';
import { registerLibraryRoutes } from './libraryRoutes.js';
import { registerSessionsRoutes } from './sessionsRoutes.js';
import { registerBulletinsRoutes } from './bulletinsRoutes.js';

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
  const routeContext = {
    router, service, emailService, upload, requireAuth, parseOrThrow, wrap,
    setSessionCookie, registrationLimiter, authLimiter, emailLimiter,
    eventProposalLimiter, communityWriteLimiter, isProduction, demoMode,
  };
  registerPublicRoutes(routeContext);
  registerAuthProfileRoutes(routeContext);
  registerAdminRoutes(routeContext);
  registerCoursesRoutes(routeContext);
  registerLibraryRoutes(routeContext);
  registerSessionsRoutes(routeContext);
  registerBulletinsRoutes(routeContext);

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
