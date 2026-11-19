import crypto from 'node:crypto';
import type { StoredSession } from '@/types/database.js';
import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type { CreateSessionInput, CursorPage, SessionListQuery, StudySession } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';

export class SessionRegistrationService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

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

        const now = Date.now();
        const start = Date.parse(input.dateHeure);
        const end = Date.parse(input.dateFin);
        if (start < now + SESSION_REGISTRATION_CUTOFF_MS) {
          throw new ValidationError('La session doit être planifiée au moins 5 minutes à l’avance.');
        }
        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          !Number.isInteger((end - start) / 60_000) ||
          end - start < 15 * 60_000 ||
          end - start > 180 * 60_000
        ) {
          throw new ValidationError('La date de fin doit être comprise entre 15 et 180 minutes après le début.');
        }
        const targetClasses = input.classeIds.map((classId) =>
          db.classes.find((schoolClass) => schoolClass.id === classId),
        );
        if (targetClasses.some((schoolClass) => !schoolClass)) {
          throw new ValidationError('Une des classes ciblées est introuvable.');
        }
        const firstClass = targetClasses[0];
        if (!firstClass) throw new ValidationError('Veuillez choisir au moins une classe cible.');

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
        if (!ses.inscritsIds.includes(actor.id)) {
          ses.inscritsIds.push(actor.id);
        }
        return toStudySession(db, ses, actor, now);
      });
    },
    };
  }
}
