import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createPublicController } from '@/modules/public/controller/publicController.js';

export function registerPublicRoutes(context: ApiRouteContext): void {
  const { router, wrap } = context;
  const controller = createPublicController(context);

  router.get('/sante', wrap(controller.health));
  router.get('/public/ministry-news', wrap(controller.ministryNews));
  router.get('/classes', wrap(controller.listClasses));
}
