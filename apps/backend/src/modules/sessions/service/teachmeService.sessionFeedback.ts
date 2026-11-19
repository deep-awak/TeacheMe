import crypto from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '../../../lib/errors.js';
import type { CreateFeedbackInput, SessionFeedback } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class SessionFeedbackService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async listFeedbacksForSession(actorId: string, sessionId: string): Promise<SessionFeedback[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
      return db.feedbacks.filter((f) => f.sessionId === sessionId);
    },

    async submitFeedback(actorId: string, sessionId: string, input: CreateFeedbackInput): Promise<SessionFeedback> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.statut !== 'TERMINEE') {
          throw new ValidationError('Les avis ne peuvent être déposés qu’après la fin de la session.');
        }
        if (ses.animateurId === actor.id) {
          throw new ValidationError('L’animateur ne peut pas s’auto-évaluer.');
        }
        const already = db.feedbacks.some((f) => f.sessionId === sessionId && f.auteurId === actor.id);
        if (already) {
          throw new ConflictError('Vous avez déjà laissé un avis pour cette session.');
        }

        const fb: SessionFeedback = {
          id: `fb-${crypto.randomUUID().slice(0, 8)}`,
          sessionId,
          auteurId: actor.id,
          auteurNom: actor.nomComplet,
          animateurId: ses.animateurId,
          note: input.note,
          commentaire: input.commentaire,
          createdAt: new Date().toISOString(),
        };
        db.feedbacks.unshift(fb);
        return fb;
      });
    },
    };
  }
}
