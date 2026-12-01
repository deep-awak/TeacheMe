import type { NextFunction, Request, Response, Router } from 'express';
import type multer from 'multer';
import type { z } from 'zod';
import type { RegistrationEmailService, TeachMeService } from '@/types/services.js';
import type { SessionTokenService } from '@/types/security.js';
import type { GoogleOAuthHelper } from '@/lib/security/googleOAuth.js';

export type AuthedRequest = Request & { userId?: string };
export type ApiMiddleware = (req: AuthedRequest, res: Response, next: NextFunction) => void;
export type ApiController = (req: AuthedRequest, res: Response) => Promise<void>;

export type ApiRouteContext = {
  router: Router;
  service: TeachMeService;
  emailService: RegistrationEmailService;
  googleOAuth: GoogleOAuthHelper;
  upload: ReturnType<typeof multer>;
  requireAuth: ApiMiddleware;
  parseOrThrow: <T>(schema: z.ZodType<T>, raw: unknown) => T;
  wrap: (handler: (req: AuthedRequest, res: Response) => Promise<void>) => ApiMiddleware;
  setSessionCookie: (req: Request, res: Response, userId: string) => void;
  registrationLimiter: ApiMiddleware;
  authLimiter: ApiMiddleware;
  emailLimiter: ApiMiddleware;
  eventProposalLimiter: ApiMiddleware;
  sessionWriteLimiter: ApiMiddleware;
  communityWriteLimiter: ApiMiddleware;
  isProduction: boolean;
  demoMode: boolean;
  emailVerificationEnabled: boolean;
  storageLocalDir?: string;
};

export type ApiControllerContext = Omit<ApiRouteContext, 'router'>;

export type ApiRouterDependencies = {
  service: TeachMeService;
  emailService: RegistrationEmailService;
  tokenService: SessionTokenService;
  googleOAuth: GoogleOAuthHelper;
  maxUploadBytes: number;
  isProduction: boolean;
  demoMode: boolean;
  emailVerificationEnabled: boolean;
  storageLocalDir?: string;
};
