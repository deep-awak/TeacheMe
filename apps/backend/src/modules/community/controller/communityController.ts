import { CreateCommunityCommentSchema, CreateCommunityPostSchema, CreateDelegateVoteSchema, CreateEventProposalSchema } from '@teachme/shared';
import { z } from 'zod';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

export function createCommunityController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    createEventProposal: async (req, res) => {
      const input = parseOrThrow(CreateEventProposalSchema, req.body);
      const proposal = await service.createEventProposal(input);
      res.status(201).json({ proposal });
    },
    getCommunity: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        kind: z.enum(['election', 'post', 'publication']).optional(),
        search: z.string().trim().max(100).optional(),
      }), req.query);
      const community = await service.getClassCommunity(req.userId ?? '', query);
      res.json({ community });
    },
    createPost: async (req, res) => {
      const input = parseOrThrow(CreateCommunityPostSchema, req.body);
      await service.createCommunityPost(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    },
    createComment: async (req, res) => {
      const input = parseOrThrow(CreateCommunityCommentSchema, req.body);
      await service.createCommunityComment(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ ok: true });
    },
    togglePostLike: async (req, res) => {
      const liked = await service.toggleCommunityPostLike(req.userId ?? '', String(req.params.id));
      res.json({ liked });
    },
    castDelegateVote: async (req, res) => {
      const { candidateId } = parseOrThrow(CreateDelegateVoteSchema, req.body);
      const result = await service.castDelegateVote(req.userId ?? '', String(req.params.id), candidateId);
      res.json(result);
    },
    answerPublication: async (req, res) => {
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
    },
    participateInEvent: async (req, res) => {
      const publication = await service.participateInEvent(req.userId ?? '', String(req.params.id));
      res.json({ publication });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
