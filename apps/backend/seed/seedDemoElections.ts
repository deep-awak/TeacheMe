import { awardProfileBadge, settleElectionIfExpired } from '../src/modules/community/service/teachmeService.communityHelpers.js';
import { startDelegateElection } from '../src/models/classGroups.js';
import type { TeachMeDatabase } from '../src/types/database.js';

export function seedDemoElections(db: TeachMeDatabase, now: Date): void {
  for (const schoolClass of db.classes) {
    const group = db.classGroups
      .filter((candidate) => candidate.classeId === schoolClass.id && candidate.memberIds.length > 0)
      .sort((left, right) => left.ordinal - right.ordinal)[0];
    if (!group) {
      throw new Error(`Aucun groupe avec élève dans la classe ${schoolClass.nom}.`);
    }

    let election = db.delegateElections.find((candidate) => candidate.id === group.electionId);
    if (!election || election.groupId !== group.id) {
      election = db.delegateElections.find((candidate) => candidate.groupId === group.id);
    }
    if (!election) election = startDelegateElection(db, group, new Date(now.getTime() - 2 * 60 * 60 * 1000));

    const candidates = [...group.memberIds].sort((left, right) => {
      const leftName = db.users.find((user) => user.id === left)?.identifiant ?? left;
      const rightName = db.users.find((user) => user.id === right)?.identifiant ?? right;
      return leftName.localeCompare(rightName);
    });
    const existingWinner = election.status === 'CLOTUREE' && election.winnerId && candidates.includes(election.winnerId)
      ? election.winnerId
      : null;
    const winnerId = existingWinner ?? candidates[0];
    if (!winnerId) throw new Error(`Aucun candidat disponible dans la classe ${schoolClass.nom}.`);

    election.candidateIds = candidates;
    if (!existingWinner) {
      const voterId = candidates.find((candidateId) => candidateId !== winnerId) ?? winnerId;
      election.voteCounts = Object.fromEntries(candidates.map((candidateId) => [candidateId, candidateId === winnerId ? 1 : 0]));
      election.votedUserIds = [voterId];
      election.status = 'OUVERTE';
      election.winnerId = null;
      election.closesAt = new Date(now.getTime() - 1).toISOString();
      settleElectionIfExpired(db, election, now.getTime());
    }

    group.delegateId = winnerId;
    const winner = db.users.find((user) => user.id === winnerId);
    if (!winner) throw new Error(`Délégué introuvable pour la classe ${schoolClass.nom}.`);
    awardProfileBadge(
      db,
      winnerId,
      {
        code: `delegate-${election.id}`,
        title: 'Délégué élu',
        description: 'Élu par son groupe lors du vote de délégué.',
        category: 'ELECTION',
      },
      election.closesAt,
    );
  }
}
