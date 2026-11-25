import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createOfficialProgramController } from '@/modules/programs/officialProgramController.js';

export function registerOfficialProgramRoutes(context: ApiRouteContext): void {
    const { router, requireAuth, upload, wrap } = context;
    const controller = createOfficialProgramController(context);
    router.get('/official-programs/context', requireAuth, wrap(controller.searchContext));
    router.get('/admin/official-programs', requireAuth, wrap(controller.list));
    router.post('/admin/official-programs/synchronize', requireAuth, wrap(controller.synchronize));
    router.post('/admin/official-programs/synchronize-and-publish', requireAuth, wrap(controller.synchronizeAndPublish));
    router.post('/admin/official-programs/:id/analyze', requireAuth, wrap(controller.analyze));
    router.post('/admin/official-programs/:id/validate', requireAuth, wrap(controller.validate));
    router.post('/admin/official-programs/:id/publish', requireAuth, wrap(controller.publish));
    router.get('/official-programs/classes/:classeId/published', requireAuth, wrap(controller.publishedForClass));
    router.get('/official-programs/:id/progress', requireAuth, wrap(controller.learningProgress));
    router.post('/official-programs/:id/chapters/:chapterId/pretest', requireAuth, wrap(controller.chapterPretest));
    router.post('/official-programs/:id/chapters/:chapterId/quiz', requireAuth, wrap(controller.chapterQuiz));
    router.patch('/official-programs/:id/chapters/:chapterId/notes', requireAuth, wrap(controller.chapterNotes));
    router.post('/admin/official-programs/classes/:classeId/upload', requireAuth, upload.single('file'), wrap(controller.upload));
    router.get('/admin/official-programs/:id/download', requireAuth, wrap(controller.download));
}
