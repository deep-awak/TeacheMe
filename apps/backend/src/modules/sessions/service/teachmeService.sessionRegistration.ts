import crypto from 'node:crypto';
import type { StoredSession } from '@/types/database.js';
import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type { CreateSessionInput, CursorPage, InviteSessionInput, RespondSessionInvitationInput, SessionListQuery, StudySession } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';

export class SessionRegistrationService {
  constructor(private readonly runtime: TeachMeServiceRuntime) { }

  operations() {
    const { store, rng, processScheduledSessions, findUserOrThrow, assertValidatedAccount, getSessionClassIds, advanceSessionSchedule, toStudySession, SESSION_REGISTRATION_CUTOFF_MS } = this.runtime;
    return {
      processScheduledSessions,

      async listSessions(actorId: string, query: SessionListQuery = {}): Promise<CursorPage<StudySession>> {
        await processScheduledSessions();
        const db = await store.read();
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const now = Date.now();

        const feedbackStats = new Map<string, { count: number; total: number }>();
        for (const feedback of db.feedbacks) {
          const stats = feedbackStats.get(feedback.sessionId) ?? { count: 0, total: 0 };
          stats.count += 1;
          stats.total += feedback.note;
          feedbackStats.set(feedback.sessionId, stats);
        }

        const sessions = db.sessions.filter((session) => {
          const targetClassIds = getSessionClassIds(session);
          const canView = actor.role === 'SUPERADMIN' || session.animateurId === actor.id ||
            Boolean(actor.classeId && targetClassIds.includes(actor.classeId));
          if (!canView) return false;
          if (query.statut === 'OUVERTE') return session.statut === 'OUVERTE';
          if (query.statut === 'LIVE') {
            return session.statut === 'TIRAGE_EFFECTUE' || session.statut === 'EN_COURS';
          }
          if (query.statut === 'TERMINEE') {
            return session.statut === 'TERMINEE' || session.statut === 'ANNULEE';
          }
          return true;
        });
        const page = paginateByCreatedAt(sessions, query);
        return {
          ...page,
          items: page.items.map((session) => {
            const stats = feedbackStats.get(session.id);
            return {
              ...toStudySession(db, session, actor, now),
              feedbackCount: stats?.count ?? 0,
              averageRating: stats ? Number((stats.total / stats.count).toFixed(1)) : null,
            };
          }),
        };
      },

      async createSession(actorId: string, input: CreateSessionInput): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          if (actor.role === 'SUPERADMIN') {
            throw new ForbiddenError('Les administrateurs ne peuvent pas créer de créneaux. Ils peuvent consulter la liste des sessions.');
          }

          const now = Date.now();
          const start = Date.parse(input.dateHeure);
          const end = Date.parse(input.dateFin);
          if (start < now + SESSION_REGISTRATION_CUTOFF_MS) {
            throw new ValidationError('La session doit être planifiée au moins 5 minutes à l’avance.');
          }
          const duration = (end - start) / 60_000;
          if (
            !Number.isFinite(start) ||
            !Number.isFinite(end) ||
            !Number.isInteger(duration) ||
            duration < 30 ||
            duration > 180 ||
            duration % 30 !== 0 ||
            start % (30 * 60_000) !== 0 ||
            end % (30 * 60_000) !== 0
          ) {
            throw new ValidationError('Le créneau doit durer 30 à 180 minutes par demi-heures.');
          }
          const targetClasses = input.classeIds.map((classId) =>
            db.classes.find((schoolClass) => schoolClass.id === classId),
          );
          if (targetClasses.some((schoolClass) => !schoolClass)) {
            throw new ValidationError('Une des classes ciblées est introuvable.');
          }
          const firstClass = targetClasses[0];
          if (!firstClass) throw new ValidationError('Veuillez choisir au moins une classe cible.');

          const overlapping = db.sessions.find((existing) => {
            if (existing.statut === 'TERMINEE' || existing.statut === 'ANNULEE') return false;
            const existingClassIds = existing.classeIds ?? (existing.classeId ? [existing.classeId] : []);
            const sharesClass = existingClassIds.some((classId) => input.classeIds.includes(classId));
            if (!sharesClass) return false;
            const existingStart = Date.parse(existing.dateHeure);
            const existingEnd = Date.parse(existing.dateFin ?? existing.dateHeure);
            return start < existingEnd && end > existingStart;
          });
          if (overlapping) throw new ValidationError('Ce créneau chevauche déjà une session de la même classe.');

          const session: StoredSession = {
            id: `ses-${crypto.randomUUID().slice(0, 8)}`,
            animateurId: actor.id,
            classeId: firstClass.id,
            classeIds: input.classeIds,
            matiere: input.matiere,
            theme: input.theme,
            dateHeure: input.dateHeure,
            dateFin: input.dateFin,
            dureeMinutes: (end - start) / 60_000,
            nbPlaces: input.nbPlaces,
            statut: 'OUVERTE',
            inscritsIds: [],
            selectionnesIds: [],
            createdAt: new Date().toISOString(),
          };
          db.sessions.unshift(session);
          for (const schoolClass of targetClasses) {
            if (!schoolClass) continue;
            db.globalPublications.unshift({
              id: `publication-session-${session.id}-${crypto.randomUUID()}`,
              authorId: actor.id,
              type: 'ANNONCE',
              classeId: schoolClass.id,
              titre: `Nouvelle session Live : ${input.theme}`,
              contenu: `${input.matiere} · ${new Date(input.dateHeure).toLocaleString('fr-FR')} · ${input.nbPlaces} places disponibles. Inscrivez-vous dans l’onglet Sessions.`,
              createdAt: new Date().toISOString(),
              quizResponses: [],
              eventParticipantIds: [],
              likedByIds: [],
              comments: [],
            });
          }
          return {
            ...toStudySession(db, session, actor, now),
            feedbackCount: 0,
            averageRating: null,
          };
        });
      },

      async registerForSession(actorId: string, sessionId: string): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);

          const ses = db.sessions.find((s) => s.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          const now = Date.now();
          advanceSessionSchedule(ses, now, rng);
          if (ses.animateurId === actor.id) {
            throw new ValidationError('Vous êtes déjà l’animateur de cette session.');
          }
          if (!actor.classeId || !getSessionClassIds(ses).includes(actor.classeId)) {
            throw new ForbiddenError('Cette session est réservée aux classes ciblées par son animateur.');
          }
          if (ses.statut !== 'OUVERTE') {
            throw new ValidationError('Les inscriptions sont closes 5 minutes avant le début.');
          }
          if (ses.inscritsIds.length >= ses.nbPlaces) {
            throw new ValidationError('Cette session a atteint son nombre maximal de places.');
          }
          if (!ses.inscritsIds.includes(actor.id)) {
            ses.inscritsIds.push(actor.id);
          }
          return toStudySession(db, ses, actor, now);
        });
      },

      async inviteForSession(actorId: string, sessionId: string, input: InviteSessionInput): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          const ses = db.sessions.find((candidate) => candidate.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          if (actor.role === 'SUPERADMIN') {
            throw new ForbiddenError('Les administrateurs ne peuvent pas inviter des participants à une session.');
          }
          if (ses.animateurId !== actor.id) {
            throw new ForbiddenError('Seul l’animateur peut inviter des participants.');
          }

          const targetClassIds = getSessionClassIds(ses);
          const candidates = input.inviteAllClass
            ? db.users.filter((user) => Boolean(user.classeId && targetClassIds.includes(user.classeId)))
            : db.users.filter((user) => input.userIds?.includes(user.id));

          ses.invitedIds ??= [];
          ses.acceptedInviteIds ??= [];
          ses.declinedInviteIds ??= [];
          for (const candidate of candidates) {
            if (!candidate.classeId || !targetClassIds.includes(candidate.classeId)) {
              throw new ForbiddenError('Une personne invitée doit appartenir à une classe ciblée.');
            }
            if (!ses.invitedIds.includes(candidate.id)) ses.invitedIds.push(candidate.id);
          }
          return toStudySession(db, ses, actor, Date.now());
        });
      },

      async respondToSessionInvitation(actorId: string, sessionId: string, input: RespondSessionInvitationInput): Promise<StudySession> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          const ses = db.sessions.find((candidate) => candidate.id === sessionId);
          if (!ses) throw new NotFoundError('Session introuvable.');
          ses.invitedIds ??= [];
          ses.acceptedInviteIds ??= [];
          ses.declinedInviteIds ??= [];
          if (!ses.invitedIds.includes(actor.id)) {
            throw new ForbiddenError('Vous n’avez pas été invité à cette session.');
          }
          ses.acceptedInviteIds = ses.acceptedInviteIds.filter((id) => id !== actor.id);
          ses.declinedInviteIds = ses.declinedInviteIds.filter((id) => id !== actor.id);
          if (input.response === 'ACCEPTEE') {
            if (!ses.inscritsIds.includes(actor.id) && ses.inscritsIds.length < ses.nbPlaces) {
              ses.inscritsIds.push(actor.id);
            }
            ses.acceptedInviteIds.push(actor.id);
          } else {
            ses.declinedInviteIds.push(actor.id);
          }
          return toStudySession(db, ses, actor, Date.now());
        });
      },
    };
  }
}
