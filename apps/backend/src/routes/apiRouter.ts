import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { NotFoundError, UnauthorizedError } from '@/lib/errors.js';
import { registerPublicRoutes } from '@/modules/public/route/publicRoutes.js';
import { registerCommunityRoutes } from '@/modules/community/route/communityRoutes.js';
import { registerAssessmentsRoutes } from '@/modules/assessments/route/assessmentsRoutes.js';
import { registerAuthRoutes } from '@/modules/auth/route/authRoutes.js';
import { registerAdminRoutes } from '@/modules/admin/route/adminRoutes.js';
import { registerCoursesRoutes } from '@/modules/courses/route/coursesRoutes.js';
import { registerLibraryRoutes } from '@/modules/library/route/libraryRoutes.js';
import { registerSessionsRoutes } from '@/modules/sessions/route/sessionsRoutes.js';
import { registerBulletinsRoutes } from '@/modules/bulletins/route/bulletinsRoutes.js';
import { registerProfileRoutes } from '@/modules/profile/route/profileRoutes.js';
import { registerOfficialProgramRoutes } from '@/modules/programs/officialProgramRoutes.js';
import { errorController } from '@/controllers/errorController.js';
import { parseOrThrow } from '@/validators/parseOrThrow.js';
import { asyncHandler } from '@/utils/asyncHandler.js';
import type { ApiRouterDependencies, AuthedRequest } from '@/types/apiRouteContext.js';

export function createApiRouter(deps: ApiRouterDependencies) {
  const {
    service,
    emailService,
    tokenService,
    googleOAuth,
    maxUploadBytes,
    isProduction,
    demoMode,
    emailVerificationEnabled,
    storageLocalDir,
  } = deps;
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
    limit: 20,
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
  const sessionWriteLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 30,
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
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      ...(isHttps ? { partitioned: true } : {}),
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

  const wrap = asyncHandler;
  const routeContext = {
    router, service, emailService, googleOAuth, upload, requireAuth, parseOrThrow, wrap,
    setSessionCookie, registrationLimiter, authLimiter, emailLimiter,
    eventProposalLimiter, sessionWriteLimiter, communityWriteLimiter, isProduction, demoMode, emailVerificationEnabled, storageLocalDir,
  };
  registerPublicRoutes(routeContext);
  registerCommunityRoutes(routeContext);
  registerAssessmentsRoutes(routeContext);
  registerAuthRoutes(routeContext);
  registerAdminRoutes(routeContext);
  registerCoursesRoutes(routeContext);
  registerLibraryRoutes(routeContext);
  registerSessionsRoutes(routeContext);
  registerBulletinsRoutes(routeContext);
  registerProfileRoutes(routeContext);
  registerOfficialProgramRoutes(routeContext);

  router.use((_req, _res, next) => next(new NotFoundError('Route API introuvable.')));
  router.use(errorController);

  return router;
}
