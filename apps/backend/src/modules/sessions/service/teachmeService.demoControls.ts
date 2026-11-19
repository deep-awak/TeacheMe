import { ForbiddenError, NotFoundError, ValidationError } from '../../../lib/errors.js';
import type { DemoElectionSummary, DemoOverview, StudySession } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class DemoControlService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, rng, demoMode, findUserOrThrow, settleElectionIfExpired, assertValidatedAccount, toStudySession } = this.runtime;
    return {
    async getDemoOverview(actorId: string): Promise<DemoOverview> {
      const snapshot = await store.read();
      const actor = findUserOrThrow(snapshot, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
      }
      if (!demoMode) return { enabled: false, sessions: [], elections: [] };

      return store.update((db) => {
        const now = Date.now();
        for (const election of db.delegateElections) settleElectionIfExpired(db, election, now);
        const admin = findUserOrThrow(db, actorId);
        const sessions = [...db.sessions]
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
          .map((session) => toStudySession(db, session, admin, now));
        const elections: DemoElectionSummary[] = db.classGroups.flatMap((group) => {
          if (!group.electionId) return [];
          const election = db.delegateElections.find((item) => item.id === group.electionId);
          if (!election) return [];
          const schoolClass = db.classes.find((candidate) => candidate.id === group.classeId);
          const winner = election.winnerId
            ? db.users.find((candidate) => candidate.id === election.winnerId)?.nomComplet ?? null
            : null;
          return [{
            id: election.id,
            className: schoolClass?.nom ?? 'Classe',
            groupOrdinal: group.ordinal,
            memberCount: group.memberIds.length,
            status: election.status,
            closesAt: election.closesAt,
            winnerName: winner,
          }];
        });
        return { enabled: true, sessions, elections };
      });
    },

    async launchDemoSession(actorId: string, sessionId: string): Promise<StudySession> {
      if (!demoMode) throw new ForbiddenError('Les commandes de démonstration sont désactivées.');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
        }
        assertValidatedAccount(actor);
        const session = db.sessions.find((candidate) => candidate.id === sessionId);
        if (!session) throw new NotFoundError('Session introuvable.');
        if (session.statut === 'ANNULEE' || session.statut === 'TERMINEE') {
          throw new ValidationError('Cette session ne peut pas être lancée en mode démonstration.');
        }
        const pool = [...new Set(session.inscritsIds)];
        if (pool.length === 0) {
          throw new ValidationError('Aucun élève inscrit : faites inscrire des élèves avant le tirage.');
        }
        for (let index = pool.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(rng() * (index + 1));
          const current = pool[index];
          const swap = pool[swapIndex];
          if (current !== undefined && swap !== undefined) {
            pool[index] = swap;
            pool[swapIndex] = current;
          }
        }
        const now = Date.now();
        session.selectionnesIds = pool.slice(0, session.nbPlaces);
        session.dateHeure = new Date(now - 1_000).toISOString();
        session.dateFin = new Date(now + 60 * 60 * 1000).toISOString();
        session.dureeMinutes = 60;
        session.statut = 'EN_COURS';
        return toStudySession(db, session, actor, now);
      });
    },

    async closeDemoElection(actorId: string, electionId: string): Promise<DemoElectionSummary> {
      if (!demoMode) throw new ForbiddenError('Les commandes de démonstration sont désactivées.');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
        }
        const election = db.delegateElections.find((candidate) => candidate.id === electionId);
        const group = election && db.classGroups.find((candidate) => candidate.id === election.groupId);
        if (!election || !group) throw new NotFoundError('Élection introuvable.');
        if (election.status !== 'OUVERTE') {
          throw new ValidationError('Cette élection est déjà clôturée.');
        }
        const now = Date.now();
        election.closesAt = new Date(now).toISOString();
        settleElectionIfExpired(db, election, now);
        const winner = election.winnerId
          ? db.users.find((candidate) => candidate.id === election.winnerId)?.nomComplet ?? null
          : null;
        return {
          id: election.id,
          className: db.classes.find((candidate) => candidate.id === group.classeId)?.nom ?? 'Classe',
          groupOrdinal: group.ordinal,
          memberCount: group.memberIds.length,
          status: election.status,
          closesAt: election.closesAt,
          winnerName: winner,
        };
      });
    },
    };
  }
}
