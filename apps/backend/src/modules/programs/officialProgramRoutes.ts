import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createOfficialProgramController } from '@/modules/programs/officialProgramController.js';

export function registerOfficialProgramRoutes(context: ApiRouteContext): void {
    const { router, requireAuth, upload, wrap } = context;
    const controller = createOfficialProgramController(context);
    router.get('/official-programs/context', requireAuth, wrap(controller.searchContext));
    router.get('/admin/official-programs', requireAuth, wrap(controller.list));
    router.post('/admin/official-programs/synchronize', requireAuth, wrap(controller.synchronize));
    router.post('/admin/official-programs/classes/:classeId/upload', requireAuth, upload.single('file'), wrap(controller.upload));
    router.get('/admin/official-programs/:id/download', requireAuth, wrap(controller.download));
}
