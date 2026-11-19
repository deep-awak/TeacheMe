import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createBulletinsController } from '@/modules/bulletins/controller/bulletinsController.js';

export function registerBulletinsRoutes(context: ApiRouteContext): void {
  const { router, upload, requireAuth, wrap } = context;
  const controller = createBulletinsController(context);

  router.get('/bulletins', requireAuth, wrap(controller.list));
  router.post('/bulletins', requireAuth, upload.single('attachment'), wrap(controller.deposit));
  router.post('/bulletins/:id/decrypt', requireAuth, wrap(controller.decrypt));
  router.get('/bulletins/audits', requireAuth, wrap(controller.listAudits));
}
