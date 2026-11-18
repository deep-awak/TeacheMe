import { z } from 'zod';
import { CreateCommunityCommentSchema, CreateCommunityPostSchema, CreateDelegateVoteSchema, CreateEventProposalSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';
import { fetchMinistryNews } from '../services/publicEducationSources.js';

export function registerPublicRoutes(context: ApiRouteContext): void {
  const { router, service, requireAuth, parseOrThrow, wrap, eventProposalLimiter, communityWriteLimiter } = context;

  router.get('/sante', (_req, res) => {
    res.json({ ok: true, service: 'teachme-api' });
  });

  router.get(
    '/public/ministry-news',
    wrap(async (_req, res) => {
      const news = await fetchMinistryNews();
      res.json({ news });
    }),
  );

  // Public list of classes for registration form
  router.get(
    '/classes',
    wrap(async (_req, res) => {
      const classes = await service.listClasses();
      res.json({ classes });
    }),
  );

  router.post(
    '/events/proposals',
    eventProposalLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateEventProposalSchema, req.body);
      const proposal = await service.createEventProposal(input);
      res.status(201).json({ proposal });
    }),
  );

  router.get(
    '/community',
    requireAuth,
    wrap(async (req, res) => {
      const community = await service.getClassCommunity(req.userId ?? '');
      res.json({ community });
    }),
  );

  router.get(
    '/assessments',
    requireAuth,
    wrap(async (req, res) => {
      const assessments = await service.listClassAssessments(req.userId ?? '');
      res.json({ assessments });
    }),
  );

  router.post(
    '/assessments/:id/submit',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const { answers } = parseOrThrow(
        z.object({ answers: z.array(z.number().int().min(0).max(5)).min(1).max(20) }),
        req.body,
      );
      const assessment = await service.submitAssessment(
        req.userId ?? '',
        String(req.params.id),
        answers,
      );
      res.json({ assessment });
    }),
  );

  router.post(
    '/community/groups/:id/posts',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCommunityPostSchema, req.body);
      await service.createCommunityPost(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    }),
  );

  router.post(
    '/community/posts/:id/comments',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCommunityCommentSchema, req.body);
      await service.createCommunityComment(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    }),
  );

  router.post(
    '/community/posts/:id/like',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const liked = await service.toggleCommunityPostLike(req.userId ?? '', String(req.params.id));
      res.json({ liked });
    }),
  );

  router.post(
    '/community/elections/:id/votes',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const { candidateId } = parseOrThrow(CreateDelegateVoteSchema, req.body);
      const result = await service.castDelegateVote(req.userId ?? '', String(req.params.id), candidateId);
      res.json(result);
    }),
  );

  router.post(
    '/community/publications/:id/answer',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const { optionIndex } = parseOrThrow(
        z.object({ optionIndex: z.number().int().min(0).max(5) }),
        req.body,
      );
      const publication = await service.answerGlobalQuiz(
        req.userId ?? '',
        String(req.params.id),
        optionIndex,
      );
      res.json({ publication });
    }),
  );

  router.post(
    '/community/publications/:id/participate',
    requireAuth,
    communityWriteLimiter,
    wrap(async (req, res) => {
      const publication = await service.participateInEvent(req.userId ?? '', String(req.params.id));
      res.json({ publication });
    }),
  );

}
