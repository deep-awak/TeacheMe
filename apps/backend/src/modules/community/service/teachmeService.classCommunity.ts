import { ValidationError } from '../../../lib/errors.js';
import type { ClassCommunity, CommunityElection, CommunityGroupSummary, CommunityPost, GlobalPublication } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class ClassCommunityService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, settleElectionIfExpired, ensureClassCommunityStudent, communityPerson, toGlobalPublication, assertValidatedAccount } = this.runtime;
    return {
    async getClassCommunity(actorId: string): Promise<ClassCommunity> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const classe = db.classes.find((candidate) => candidate.id === actor.classeId);
        if (!classe) throw new ValidationError('Classe introuvable pour ce compte.');

        for (const election of db.delegateElections) settleElectionIfExpired(db, election);

        const groups = db.classGroups
          .filter((group) => group.classeId === classe.id)
          .sort((left, right) => left.ordinal - right.ordinal);
        const groupIds = new Set(groups.map((group) => group.id));
        const groupSummaries: CommunityGroupSummary[] = groups.map((group) => ({
          id: group.id,
          classeId: classe.id,
          classeNom: classe.nom,
          ordinal: group.ordinal,
          memberCount: group.memberIds.length,
          isMyGroup: group.memberIds.includes(actor.id),
          delegate: group.delegateId ? communityPerson(db, group.delegateId) : null,
        }));

        const posts: CommunityPost[] = db.communityPosts
          .filter((post) => groupIds.has(post.groupId))
          .flatMap((post) => {
            const group = groups.find((candidate) => candidate.id === post.groupId);
            const author = communityPerson(db, post.authorId);
            if (!group || !author) return [];
            return [{
              id: post.id,
              groupId: post.groupId,
              groupOrdinal: group.ordinal,
              author,
              content: post.content,
              likeCount: post.likedByIds.length,
              likedByMe: post.likedByIds.includes(actor.id),
              comments: post.comments.flatMap((comment) => {
                const commentAuthor = communityPerson(db, comment.authorId);
                return commentAuthor
                  ? [{
                      id: comment.id,
                      author: commentAuthor,
                      content: comment.content,
                      createdAt: comment.createdAt,
                    }]
                  : [];
              }),
              createdAt: post.createdAt,
            }];
          })
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

        const elections: CommunityElection[] = db.delegateElections
          .filter((election) => groupIds.has(election.groupId))
          .flatMap((election) => {
            const group = groups.find((candidate) => candidate.id === election.groupId);
            if (!group) return [];
            const result: CommunityElection = {
              id: election.id,
              groupId: group.id,
              groupOrdinal: group.ordinal,
              startedAt: election.startedAt,
              closesAt: election.closesAt,
              status: election.status,
              candidates: election.candidateIds.flatMap((candidateId) => {
                const candidate = communityPerson(db, candidateId);
                return candidate ? [candidate] : [];
              }),
              hasVoted: election.votedUserIds.includes(actor.id),
              winner: election.winnerId ? communityPerson(db, election.winnerId) : null,
            };
            if (election.status !== 'OUVERTE') result.voteCounts = election.voteCounts;
            return [result];
          })
          .sort((left, right) => right.startedAt.localeCompare(left.startedAt));

        const globalPublications = db.globalPublications
          .filter((publication) => !publication.classeId || publication.classeId === actor.classeId)
          .map((publication) => toGlobalPublication(db, publication, actor.id))
          .filter((publication): publication is GlobalPublication => publication !== null)
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

        return {
          classeNom: classe.nom,
          currentGroupId: groups.find((group) => group.memberIds.includes(actor.id))?.id ?? null,
          groups: groupSummaries,
          posts,
          globalPublications,
          elections,
        };
      });
    },
    };
  }
}
