import { NotFoundError } from '@/lib/errors.js';
import { resolveLocalPublicMediaFile } from '@/lib/storage/localPublicMediaStorage.js';
import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createCoursesController } from '@/modules/courses/controller/coursesController.js';

export function registerCoursesRoutes(context: ApiRouteContext): void {
  const { router, upload, requireAuth, wrap, demoMode, storageLocalDir } = context;
  const controller = createCoursesController(context);

  if (demoMode && storageLocalDir) {
    router.get('/courses/public-media/:folder/:fileName', (req, res, next) => {
      const fullPath = resolveLocalPublicMediaFile(
        storageLocalDir,
        String(req.params.folder),
        String(req.params.fileName),
      );
      if (!fullPath) {
        next(new NotFoundError('Média introuvable.'));
        return;
      }
      res.sendFile(fullPath, (error) => {
        if (error) next(new NotFoundError('Média introuvable.'));
      });
    });
  }

  router.get('/courses/public', wrap(controller.listPublic));
  router.get('/courses', requireAuth, wrap(controller.list));
  router.post('/courses', requireAuth, wrap(controller.create));
  router.patch('/courses/:id/visibility', requireAuth, wrap(controller.setVisibility));
  router.post('/courses/:id/complete', requireAuth, wrap(controller.complete));
  router.post('/courses/:id/assets', requireAuth, upload.single('file'), wrap(controller.uploadAsset));
}
