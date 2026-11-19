import { ForbiddenError, NotFoundError, ValidationError } from '../../../lib/errors.js';
import type { StudySession } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class SessionLifecycleService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, rng, findUserOrThrow, assertValidatedAccount, advanceSessionSchedule, toStudySession } = this.runtime;
    return {
    async drawParticipants(actorId: string, sessionId: string): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul l’animateur ou le superadmin peut lancer le tirage au sort.');
        }
        const now = Date.now();
        advanceSessionSchedule(ses, now, rng);
        if (ses.statut === 'OUVERTE') {
          throw new ValidationError('Le tirage au sort est effectué automatiquement 5 minutes avant le début.');
        }
        return toStudySession(db, ses, actor, now);
      });
    },

    async updateSessionStatus(
      actorId: string,
      sessionId: string,
      statut: 'ANNULEE',
    ): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul l’animateur peut changer le statut de cette session.');
        }
        advanceSessionSchedule(ses, Date.now(), rng);
        if (ses.statut === 'TERMINEE') {
          throw new ValidationError('Cette session est déjà terminée.');
        }
        ses.statut = statut;
        return toStudySession(db, ses, actor, Date.now());
      });
    },
    };
  }
}
