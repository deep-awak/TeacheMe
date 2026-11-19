import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createAssessmentsController } from '@/modules/assessments/controller/assessmentsController.js';

export function registerAssessmentsRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, wrap, communityWriteLimiter } = context;
  const controller = createAssessmentsController(context);

  router.get('/assessments', requireAuth, wrap(controller.list));
  router.post(
    '/assessments/:id/submit',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.submit),
  );
}
