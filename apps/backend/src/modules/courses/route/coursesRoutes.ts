import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createCoursesController } from '@/modules/courses/controller/coursesController.js';

export function registerCoursesRoutes(context: ApiRouteContext): void {
  const { router, upload, requireAuth, wrap } = context;
  const controller = createCoursesController(context);

  router.get('/courses/public', wrap(controller.listPublic));
  router.get('/courses', requireAuth, wrap(controller.list));
  router.post('/courses', requireAuth, wrap(controller.create));
  router.post('/courses/:id/assets', requireAuth, upload.single('file'), wrap(controller.uploadAsset));
}
