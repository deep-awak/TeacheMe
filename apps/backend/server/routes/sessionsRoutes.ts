import { z } from 'zod';
import { CreateFeedbackSchema, CreateSessionSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerSessionsRoutes(context: ApiRouteContext): void {
  const { router, service, requireAuth, parseOrThrow, wrap } = context;

  // Sessions & Tirage au sort
  router.get(
    '/sessions',
    requireAuth,
    wrap(async (req, res) => {
      const sessions = await service.listSessions(req.userId ?? '');
      res.json({ sessions });
    }),
  );

  router.post(
    '/sessions',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateSessionSchema, req.body);
      const session = await service.createSession(req.userId ?? '', input);
      res.status(201).json({ session });
    }),
  );

  router.post(
    '/sessions/:id/register',
    requireAuth,
    wrap(async (req, res) => {
      const session = await service.registerForSession(req.userId ?? '', String(req.params.id));
      res.json({ session });
    }),
  );

  router.post(
    '/sessions/:id/draw',
    requireAuth,
    wrap(async (req, res) => {
      const session = await service.drawParticipants(req.userId ?? '', String(req.params.id));
      res.json({ session });
    }),
  );

  router.patch(
    '/sessions/:id/status',
    requireAuth,
    wrap(async (req, res) => {
      const { statut } = parseOrThrow(
        z.object({ statut: z.literal('ANNULEE') }),
        req.body,
      );
      const session = await service.updateSessionStatus(req.userId ?? '', String(req.params.id), statut);
      res.json({ session });
    }),
  );

  // Feedback
  router.get(
    '/sessions/:id/feedback',
    requireAuth,
    wrap(async (req, res) => {
      const feedbacks = await service.listFeedbacksForSession(req.userId ?? '', String(req.params.id));
      res.json({ feedbacks });
    }),
  );

  router.post(
    '/sessions/:id/feedback',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateFeedbackSchema, req.body);
      const feedback = await service.submitFeedback(req.userId ?? '', String(req.params.id), input);
      res.status(201).json({ feedback });
    }),
  );

}
