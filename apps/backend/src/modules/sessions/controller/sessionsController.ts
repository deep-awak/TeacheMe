import { z } from 'zod';
import { CreateFeedbackSchema, CreateSessionSchema, UpdateSessionSchema, InviteSessionSchema, RespondSessionInvitationSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

const SessionIdSchema = z.string().trim().regex(/^ses-[a-z0-9]+$/, 'Identifiant de session invalide');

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
    update: async (req, res) => {
      const input = parseOrThrow(UpdateSessionSchema, req.body);
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const session = await service.updateSession(req.userId ?? '', sessionId, input);
      res.json({ session });
    },
    delete: async (req, res) => {
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      await service.deleteSession(req.userId ?? '', sessionId);
      res.json({ ok: true });
    },
    register: async (req, res) => {
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const session = await service.registerForSession(req.userId ?? '', sessionId);
      res.json({ session });
    },
    updateStatus: async (req, res) => {
      const { statut } = parseOrThrow(z.object({ statut: z.literal('ANNULEE') }), req.body);
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const session = await service.updateSessionStatus(req.userId ?? '', sessionId, statut);
      res.json({ session });
    },
    listFeedback: async (req, res) => {
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const feedbacks = await service.listFeedbacksForSession(req.userId ?? '', sessionId);
      res.json({ feedbacks });
    },
    submitFeedback: async (req, res) => {
      const input = parseOrThrow(CreateFeedbackSchema, req.body);
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const feedback = await service.submitFeedback(req.userId ?? '', sessionId, input);
      res.status(201).json({ feedback });
    },
    invite: async (req, res) => {
      const input = parseOrThrow(InviteSessionSchema, req.body);
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const session = await service.inviteForSession(req.userId ?? '', sessionId, input);
      res.json({ session });
    },
    respondInvitation: async (req, res) => {
      const input = parseOrThrow(RespondSessionInvitationSchema, req.body);
      const sessionId = parseOrThrow(SessionIdSchema, String(req.params?.id ?? ''));
      const session = await service.respondToSessionInvitation(req.userId ?? '', sessionId, input);
      res.json({ session });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
