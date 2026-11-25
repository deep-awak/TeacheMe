import { z } from 'zod';
import { CreateFeedbackSchema, CreateSessionSchema, InviteSessionSchema, RespondSessionInvitationSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

export function createSessionsController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    list: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        statut: z.enum(['OUVERTE', 'LIVE', 'TERMINEE']).optional(),
      }), req.query);
      const sessions = await service.listSessions(req.userId ?? '', query);
      res.json({ sessions });
    },
    create: async (req, res) => {
      const input = parseOrThrow(CreateSessionSchema, req.body);
      const session = await service.createSession(req.userId ?? '', input);
      res.status(201).json({ session });
    },
    register: async (req, res) => {
      const session = await service.registerForSession(req.userId ?? '', String(req.params.id));
      res.json({ session });
    },
    updateStatus: async (req, res) => {
      const { statut } = parseOrThrow(z.object({ statut: z.literal('ANNULEE') }), req.body);
      const session = await service.updateSessionStatus(req.userId ?? '', String(req.params.id), statut);
      res.json({ session });
    },
    listFeedback: async (req, res) => {
      const feedbacks = await service.listFeedbacksForSession(req.userId ?? '', String(req.params.id));
      res.json({ feedbacks });
    },
    submitFeedback: async (req, res) => {
      const input = parseOrThrow(CreateFeedbackSchema, req.body);
      const feedback = await service.submitFeedback(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ feedback });
    },
    invite: async (req, res) => {
      const input = parseOrThrow(InviteSessionSchema, req.body);
      const session = await service.inviteForSession(req.userId ?? '', String(req.params.id), input);
      res.json({ session });
    },
    respondInvitation: async (req, res) => {
      const input = parseOrThrow(RespondSessionInvitationSchema, req.body);
      const session = await service.respondToSessionInvitation(req.userId ?? '', String(req.params.id), input);
      res.json({ session });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
