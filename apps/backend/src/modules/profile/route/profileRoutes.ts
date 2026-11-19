import type { ApiRouteContext } from '../../../types/apiRouteContext.js';
import { createProfileController } from '../controller/profileController.js';

export function registerProfileRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, wrap } = context;
  const controller = createProfileController(context);

  router.put('/profile', requireAuth, wrap(controller.update));
  router.get('/profile/learning', requireAuth, wrap(controller.getLearning));
}
