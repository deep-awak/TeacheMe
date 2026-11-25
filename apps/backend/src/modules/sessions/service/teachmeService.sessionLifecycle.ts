import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type { StudySession, UpdateSessionInput } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';

export class SessionLifecycleService {
  constructor(private readonly runtime: TeachMeServiceRuntime) { }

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

      async updateSession(
        actorId: string,
        sessionId: string,
        _input: UpdateSessionInput,
      ): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          const ses = db.sessions.find((session) => session.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
            throw new ForbiddenError('Seul l’animateur ou le superadmin peut modifier cette session.');
          }
          throw new ValidationError('Une fois ouvert, un créneau ne peut plus être modifié. Il peut uniquement être annulé.');
        });
      },

      async deleteSession(actorId: string, sessionId: string): Promise<void> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          const ses = db.sessions.find((session) => session.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
            throw new ForbiddenError('Seul l’animateur ou le superadmin peut supprimer cette session.');
          }
          advanceSessionSchedule(ses, Date.now(), rng);
          if (ses.statut !== 'OUVERTE') {
            throw new ValidationError('Une session commencée ou terminée ne peut pas être supprimée.');
          }
          db.sessions = db.sessions.filter((session) => session.id !== sessionId);
          db.globalPublications = db.globalPublications.filter((publication) => !publication.id.includes(`session-${sessionId}-`));
          db.feedbacks = db.feedbacks.filter((feedback) => feedback.sessionId !== sessionId);
          return undefined;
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
