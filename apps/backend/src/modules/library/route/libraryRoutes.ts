import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createLibraryController } from '@/modules/library/controller/libraryController.js';

export function registerLibraryRoutes(context: ApiRouteContext): void {
  const { router, upload, requireAuth, wrap } = context;
  const controller = createLibraryController(context);

  router.get('/library', requireAuth, wrap(controller.list));
  router.post('/library/folders', requireAuth, wrap(controller.createFolder));
  router.patch('/library/:id/folder', requireAuth, wrap(controller.moveResource));
  router.post('/library', requireAuth, upload.single('file'), wrap(controller.upload));
  router.post('/library/:id/share', requireAuth, wrap(controller.share));
  router.get('/library/:id/download', requireAuth, wrap(controller.download));
  router.delete('/library/:id', requireAuth, wrap(controller.delete));
}
