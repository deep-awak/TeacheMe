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
        input: UpdateSessionInput,
      ): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          const ses = db.sessions.find((session) => session.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
            throw new ForbiddenError('Seul l’animateur ou le superadmin peut modifier cette session.');
          }
          advanceSessionSchedule(ses, Date.now(), rng);
          if (ses.statut !== 'OUVERTE') {
            throw new ValidationError('Une session commencée ou terminée ne peut plus être modifiée.');
          }

          const start = Date.parse(input.dateHeure);
          const end = Date.parse(input.dateFin);
          const duration = (end - start) / 60_000;
          if (start < Date.now() + 5 * 60_000) {
            throw new ValidationError('La session doit être planifiée au moins 5 minutes à l’avance.');
          }
          if (!Number.isInteger(duration) || duration < 30 || duration > 180 || duration % 30 !== 0) {
            throw new ValidationError('Le créneau doit durer 30 à 180 minutes par demi-heures.');
          }
          if (start % (30 * 60_000) !== 0 || end % (30 * 60_000) !== 0) {
            throw new ValidationError('Le début et la fin doivent être alignés sur une demi-heure.');
          }
          const targetClasses = input.classeIds.map((classId) => db.classes.find((schoolClass) => schoolClass.id === classId));
          if (targetClasses.some((schoolClass) => !schoolClass)) {
            throw new ValidationError('Une des classes ciblées est introuvable.');
          }

          if (input.nbPlaces < ses.inscritsIds.length) {
            throw new ValidationError(`Cette session compte déjà ${ses.inscritsIds.length} inscrit(s).`);
          }

          const overlapping = db.sessions.find((existing) => {
            if (existing.id === sessionId || existing.statut === 'TERMINEE' || existing.statut === 'ANNULEE') return false;
            const existingClassIds = existing.classeIds ?? (existing.classeId ? [existing.classeId] : []);
            if (!existingClassIds.some((classId) => input.classeIds.includes(classId))) return false;
            const existingStart = Date.parse(existing.dateHeure);
            const existingEnd = Date.parse(existing.dateFin ?? existing.dateHeure);
            return start < existingEnd && end > existingStart;
          });
          if (overlapping) throw new ValidationError('Ce créneau chevauche déjà une autre session de la même classe.');

          ses.matiere = input.matiere;
          ses.theme = input.theme;
          ses.classeId = targetClasses[0]!.id;
          ses.classeIds = input.classeIds;
          ses.dateHeure = input.dateHeure;
          ses.dateFin = input.dateFin;
          ses.dureeMinutes = duration;
          ses.nbPlaces = input.nbPlaces;
          for (const publication of db.globalPublications) {
            if (publication.id.includes(`session-${sessionId}-`)) {
              publication.titre = `Nouvelle session Live : ${input.theme}`;
              publication.contenu = `${input.matiere} · ${new Date(input.dateHeure).toLocaleString('fr-FR')} · ${input.nbPlaces} places disponibles. Inscrivez-vous dans l’onglet Sessions.`;
            }
          }
          return toStudySession(db, ses, actor, Date.now());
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
