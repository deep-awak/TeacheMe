import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createProfileController } from '@/modules/profile/controller/profileController.js';

export function registerProfileRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, wrap } = context;
  const controller = createProfileController(context);

  router.put('/profile', requireAuth, wrap(controller.update));
  router.get('/profile/learning', requireAuth, wrap(controller.getLearning));
  router.get('/profile/dashboard', requireAuth, wrap(controller.getDashboard));
  router.get('/profile/leaderboard', requireAuth, wrap(controller.getLeaderboard));
}
