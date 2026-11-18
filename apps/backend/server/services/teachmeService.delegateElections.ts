import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors.js';
import type { DelegateElection } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class DelegateElectionService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, settleElectionIfExpired, ensureClassCommunityStudent, assertValidatedAccount } = this.runtime;
    return {
    async castDelegateVote(
      actorId: string,
      electionId: string,
      candidateId: string,
    ): Promise<{ accepted: boolean; status: DelegateElection['status'] }> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const election = db.delegateElections.find((candidate) => candidate.id === electionId);
        const group = election && db.classGroups.find((candidate) => candidate.id === election.groupId);
        if (!election || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Scrutin de cette classe introuvable.');
        }
        settleElectionIfExpired(db, election);
        if (election.status !== 'OUVERTE') return { accepted: false, status: election.status };
        if (!group.memberIds.includes(actor.id)) {
          throw new ForbiddenError('Seuls les membres de ce groupe peuvent voter à cette élection.');
        }
        if (!election.candidateIds.includes(candidateId)) {
          throw new ValidationError('Ce candidat ne figure pas sur le bulletin.');
        }
        if (election.votedUserIds.includes(actor.id)) {
          throw new ConflictError('Votre bulletin a déjà été enregistré.');
        }

        election.votedUserIds.push(actor.id);
        election.voteCounts[candidateId] = (election.voteCounts[candidateId] ?? 0) + 1;
        return { accepted: true, status: election.status };
      });
    },
    };
  }
}
