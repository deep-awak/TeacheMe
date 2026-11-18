import type { NextFunction, Request, Response, Router } from 'express';
import type multer from 'multer';
import type { z } from 'zod';
import type { RegistrationEmailService } from '../services/emailService.js';
import type { TeachMeService } from '../services/teachmeService.js';

type AuthedRequest = Request & { userId?: string };
type Middleware = (req: AuthedRequest, res: Response, next: NextFunction) => void;

export type ApiRouteContext = {
  router: Router;
  service: TeachMeService;
  emailService: RegistrationEmailService;
  upload: ReturnType<typeof multer>;
  requireAuth: Middleware;
  parseOrThrow: <T>(schema: z.ZodType<T>, raw: unknown) => T;
  wrap: (handler: (req: AuthedRequest, res: Response) => Promise<void>) => Middleware;
  setSessionCookie: (req: Request, res: Response, userId: string) => void;
  registrationLimiter: Middleware;
  authLimiter: Middleware;
  emailLimiter: Middleware;
  eventProposalLimiter: Middleware;
  communityWriteLimiter: Middleware;
  isProduction: boolean;
  demoMode: boolean;
};
