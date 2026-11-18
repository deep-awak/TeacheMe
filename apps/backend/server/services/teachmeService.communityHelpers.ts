import crypto from 'node:crypto';
import { type StoredUser, type StoredProfileBadge, type TeachMeDatabase } from '../store/jsonStore.js';
import { ForbiddenError } from '../errors.js';
import type { GlobalPublication, DelegateElection, ProfileBadge } from '@teachme/shared';
import { type StoredGlobalPublication } from '../store/jsonStore.js';
import { toPublicUser } from './teachmeService.userHelpers.js';

export const awardProfileBadge = (
  db: TeachMeDatabase,
  userId: string,
  badge: Omit<ProfileBadge, 'id' | 'earnedAt'>,
  earnedAt = new Date().toISOString(),
): void => {
  db.profileBadges ??= [];
  if (db.profileBadges.some((existing) => existing.userId === userId && existing.code === badge.code)) {
    return;
  }
  const awarded: StoredProfileBadge = {
    ...badge,
    id: `badge-${crypto.randomUUID()}`,
    userId,
    earnedAt,
  };
  db.profileBadges.push(awarded);
};


export const settleElectionIfExpired = (db: TeachMeDatabase, election: DelegateElection, now = Date.now()): void => {
  if (election.status !== 'OUVERTE' || Date.parse(election.closesAt) > now) return;

  const maximumVotes = Math.max(0, ...election.candidateIds.map((id) => election.voteCounts[id] ?? 0));
  const leaders = election.candidateIds.filter((id) => (election.voteCounts[id] ?? 0) === maximumVotes);
  if (leaders.length !== 1) {
    election.status = 'EGALITE';
    election.winnerId = null;
    return;
  }

  const winnerId = leaders[0];
  if (!winnerId) {
    election.status = 'EGALITE';
    return;
  }
  election.status = 'CLOTUREE';
  election.winnerId = winnerId;
  const group = db.classGroups.find((candidate) => candidate.id === election.groupId);
  if (group) group.delegateId = winnerId;
  const winner = db.users.find((candidate) => candidate.id === winnerId);
  if (winner) {
    awardProfileBadge(
      db,
      winnerId,
      {
        code: `delegate-${election.id}`,
        title: 'Délégué élu',
        description: 'Élu par son groupe lors du vote de délégué.',
        category: 'ELECTION',
      },
      new Date(now).toISOString(),
    );
  }
};


export const ensureClassCommunityStudent = (actor: StoredUser): void => {
  if (actor.role === 'SUPERADMIN' || !actor.classeId) {
    throw new ForbiddenError('Le fil de classe est réservé aux élèves rattachés à une classe.');
  }
};

export const communityPerson = (db: TeachMeDatabase, userId: string) => {
  const person = db.users.find((candidate) => candidate.id === userId);
  if (!person) return null;
  const publicPerson = toPublicUser(person, db.classes);
  return { id: person.id, nomComplet: person.nomComplet, avatarId: publicPerson.avatarId };
};

export const toGlobalPublication = (
  db: TeachMeDatabase,
  publication: StoredGlobalPublication,
  actorId: string,
  canSeeQuizResults = false,
): GlobalPublication | null => {
  const author = communityPerson(db, publication.authorId);
  if (!author) return null;
  const comments = publication.comments.flatMap((comment) => {
    const commentAuthor = communityPerson(db, comment.authorId);
    return commentAuthor
      ? [{ id: comment.id, author: commentAuthor, content: comment.content, createdAt: comment.createdAt }]
      : [];
  });
  const quizResponse = publication.quizResponses.find((response) => response.userId === actorId);
  const quiz = publication.quizOptions
    ? {
        options: publication.quizOptions,
        responseCount: publication.quizResponses.length,
        ...(quizResponse ? { myAnswerIndex: quizResponse.optionIndex } : {}),
        ...(canSeeQuizResults || quizResponse
          ? {
              correctAnswerIndex: publication.quizCorrectIndex ?? undefined,
              responseCounts: publication.quizOptions.map(
                (_, index) =>
                  publication.quizResponses.filter((response) => response.optionIndex === index).length,
              ),
            }
          : {}),
      }
    : undefined;

  return {
    id: publication.id,
    type: publication.type,
    classeId: publication.classeId ?? null,
    classeNom: publication.classeId
      ? db.classes.find((schoolClass) => schoolClass.id === publication.classeId)?.nom ?? null
      : null,
    titre: publication.titre,
    contenu: publication.contenu,
    author,
    createdAt: publication.createdAt,
    imageKey: publication.imageKey,
    videoId: publication.videoId,
    eventStartsAt: publication.eventStartsAt,
    eventFormat: publication.eventFormat,
    eventLieu: publication.eventLieu,
    eventPeriod: publication.eventPeriod,
    likeCount: publication.likedByIds.length,
    likedByMe: publication.likedByIds.includes(actorId),
    comments,
    ...(publication.type === 'EVENEMENT'
      ? {
          eventParticipantCount: publication.eventParticipantIds?.length ?? 0,
          isRegisteredForEvent: publication.eventParticipantIds?.includes(actorId) ?? false,
        }
      : {}),
    ...(publication.type === 'CONCOURS' && publication.classeId
      ? {
          contestGroupScores: db.classGroups
            .filter((group) => group.classeId === publication.classeId)
            .map((group) => ({
              ordinal: group.ordinal,
              score: publication.quizResponses.filter((response) =>
                group.memberIds.includes(response.userId) &&
                response.optionIndex === publication.quizCorrectIndex,
              ).length,
            }))
            .sort((left, right) => right.score - left.score || left.ordinal - right.ordinal),
        }
      : {}),
    ...(quiz ? { quiz } : {}),
  };
};

