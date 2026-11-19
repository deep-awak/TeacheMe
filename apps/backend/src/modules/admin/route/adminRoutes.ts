import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createAdminController } from '@/modules/admin/controller/adminController.js';

export function registerAdminRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, emailLimiter, communityWriteLimiter, wrap } = context;
  const controller = createAdminController(context);

  router.get('/admin/demo', requireAuth, wrap(controller.getDemoOverview));
  router.post('/admin/demo/sessions/:id/launch', requireAuth, wrap(controller.launchDemoSession));
  router.post('/admin/demo/elections/:id/close', requireAuth, wrap(controller.closeDemoElection));
  router.get('/admin/users', requireAuth, wrap(controller.listUsers));
  router.get('/admin/event-proposals', requireAuth, wrap(controller.listEventProposals));
  router.get('/admin/publications', requireAuth, wrap(controller.listPublications));
  router.post('/admin/publications', requireAuth, communityWriteLimiter, wrap(controller.createPublication));
  router.post('/admin/assessments', requireAuth, communityWriteLimiter, wrap(controller.createAssessment));
  router.post('/admin/event-proposals/:id/publish', requireAuth, wrap(controller.publishEventProposal));
  router.patch('/admin/users/:id/status', requireAuth, wrap(controller.setAccountStatus));
  router.post('/admin/beneficiaries', requireAuth, emailLimiter, wrap(controller.createBeneficiary));
  router.post('/admin/classes', requireAuth, wrap(controller.createClass));
}
