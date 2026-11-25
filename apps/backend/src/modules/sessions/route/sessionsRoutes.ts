import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createSessionsController } from '@/modules/sessions/controller/sessionsController.js';

export function registerSessionsRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, sessionWriteLimiter, wrap } = context;
  const controller = createSessionsController(context);

  router.get('/sessions', requireAuth, wrap(controller.list));
  router.post('/sessions', requireAuth, sessionWriteLimiter, wrap(controller.create));
  router.patch('/sessions/:id', requireAuth, sessionWriteLimiter, wrap(controller.update));
  router.delete('/sessions/:id', requireAuth, sessionWriteLimiter, wrap(controller.delete));
  router.post('/sessions/:id/register', requireAuth, wrap(controller.register));
  router.post('/sessions/:id/invite', requireAuth, wrap(controller.invite));
  router.post('/sessions/:id/invitation-response', requireAuth, wrap(controller.respondInvitation));
  router.patch('/sessions/:id/status', requireAuth, wrap(controller.updateStatus));
  router.get('/sessions/:id/feedback', requireAuth, wrap(controller.listFeedback));
  router.post('/sessions/:id/feedback', requireAuth, wrap(controller.submitFeedback));
}
