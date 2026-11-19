import type { ApiRouteContext } from '@/types/apiRouteContext.js';
import { createCommunityController } from '@/modules/community/controller/communityController.js';

export function registerCommunityRoutes(context: ApiRouteContext): void {
  const { router, requireAuth, wrap, eventProposalLimiter, communityWriteLimiter } = context;
  const controller = createCommunityController(context);

  router.post('/events/proposals', eventProposalLimiter, wrap(controller.createEventProposal));
  router.get('/community', requireAuth, wrap(controller.getCommunity));
  router.post(
    '/community/groups/:id/posts',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.createPost),
  );
  router.post(
    '/community/posts/:id/comments',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.createComment),
  );
  router.post(
    '/community/posts/:id/like',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.togglePostLike),
  );
  router.post(
    '/community/elections/:id/votes',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.castDelegateVote),
  );
  router.post(
    '/community/publications/:id/answer',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.answerPublication),
  );
  router.post(
    '/community/publications/:id/participate',
    requireAuth,
    communityWriteLimiter,
    wrap(controller.participateInEvent),
  );
}
