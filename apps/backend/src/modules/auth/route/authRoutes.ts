import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createAuthController } from '@/modules/auth/controller/authController.js';

export function registerAuthRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, registrationLimiter, authLimiter, emailLimiter, wrap } = context;
  const controller = createAuthController(context);

  router.post('/auth/register', registrationLimiter, wrap(controller.register));
  router.post('/auth/verify-email', emailLimiter, wrap(controller.verifyEmail));
  router.post('/auth/resend-verification', emailLimiter, wrap(controller.resendVerification));
  router.post('/auth/login', authLimiter, wrap(controller.login));
  router.post('/auth/logout', wrap(controller.logout));
  router.get('/auth/me', requireAuth, wrap(controller.getCurrentUser));
}
