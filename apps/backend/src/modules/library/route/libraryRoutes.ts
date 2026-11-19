import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createLibraryController } from '@/modules/library/controller/libraryController.js';

export function registerLibraryRoutes(context: ApiRouteContext): void {
  const { router, upload, requireAuth, wrap } = context;
  const controller = createLibraryController(context);

  router.get('/library', requireAuth, wrap(controller.list));
  router.get('/library/recipients', requireAuth, wrap(controller.listRecipients));
  router.post('/library/folders', requireAuth, wrap(controller.createFolder));
  router.patch('/library/folders/:folderId', requireAuth, wrap(controller.updateFolder));
  router.delete('/library/folders/:folderId', requireAuth, wrap(controller.deleteFolder));
  router.post('/library', requireAuth, upload.single('file'), wrap(controller.upload));
  router.patch('/library/:id', requireAuth, wrap(controller.updateResource));
  router.patch('/library/:id/folder', requireAuth, wrap(controller.moveResource));
  router.patch('/library/:id/visibility', requireAuth, wrap(controller.updateVisibility));
  router.post('/library/:id/share', requireAuth, wrap(controller.share));
  router.delete('/library/:id/share/:userId', requireAuth, wrap(controller.unshare));
  router.get('/library/:id/download', requireAuth, wrap(controller.download));
  router.delete('/library/:id', requireAuth, wrap(controller.delete));
}
