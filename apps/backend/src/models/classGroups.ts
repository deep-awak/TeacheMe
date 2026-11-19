import crypto from 'node:crypto';
import type { ClassGroup, DelegateElection } from '@teachme/shared';
import type { TeachMeDatabase, StoredUser } from '../types/database.js';

export const CLASS_GROUP_CAPACITY = 25;
export const DELEGATE_ELECTION_DURATION_MS = 60 * 60 * 1000;

export function startDelegateElection(db: TeachMeDatabase, group: ClassGroup, startedAt = new Date()): DelegateElection {
  const election: DelegateElection = {
    id: `election-${crypto.randomUUID()}`,
    groupId: group.id,
    candidateIds: [...group.memberIds],
    votedUserIds: [],
    voteCounts: Object.fromEntries(group.memberIds.map((id) => [id, 0])),
    startedAt: startedAt.toISOString(),
    closesAt: new Date(startedAt.getTime() + DELEGATE_ELECTION_DURATION_MS).toISOString(),
    status: 'OUVERTE',
    winnerId: null,
  };
  group.electionId = election.id;
  db.delegateElections.push(election);
  return election;
}

export function assignStudentToClassGroup(
  db: TeachMeDatabase,
  user: StoredUser,
  assignedAt = new Date(),
): ClassGroup | null {
  if (
    user.role === 'SUPERADMIN' ||
    user.statut !== 'VALIDE' ||
    !user.classeId
  ) {
    return null;
  }

  const existingGroup = db.classGroups.find((group) => group.memberIds.includes(user.id));
  if (existingGroup) return existingGroup;

  const groups = db.classGroups
    .filter((group) => group.classeId === user.classeId)
    .sort((left, right) => left.ordinal - right.ordinal);
  let group = groups.find((candidate) => candidate.memberIds.length < CLASS_GROUP_CAPACITY);

  if (!group) {
    group = {
      id: `group-${crypto.randomUUID()}`,
      classeId: user.classeId,
      ordinal: (groups.at(-1)?.ordinal ?? 0) + 1,
      memberIds: [],
      delegateId: null,
      electionId: null,
      createdAt: assignedAt.toISOString(),
    };
    db.classGroups.push(group);
  }

  group.memberIds.push(user.id);
  if (group.memberIds.length === CLASS_GROUP_CAPACITY && !group.electionId) {
    startDelegateElection(db, group, assignedAt);
  }
  return group;
}

export function ensureClassGroups(db: TeachMeDatabase): void {
  db.classGroups ??= [];
  db.communityPosts ??= [];
  db.globalPublications ??= [];
  db.delegateElections ??= [];

  const knownUsers = new Set(db.users.map((user) => user.id));
  for (const group of db.classGroups) {
    group.memberIds = [...new Set(group.memberIds.filter((userId) => knownUsers.has(userId)))];
    if (group.delegateId && !knownUsers.has(group.delegateId)) group.delegateId = null;
    if (group.electionId && !db.delegateElections.some((election) => election.id === group.electionId)) {
      group.electionId = null;
    }
  }

  const assignedUserIds = new Set(db.classGroups.flatMap((group) => group.memberIds));
  const unassignedStudents = db.users
    .filter(
      (user) =>
        user.role !== 'SUPERADMIN' &&
        user.statut === 'VALIDE' &&
        user.classeId &&
        !assignedUserIds.has(user.id),
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));

  for (const user of unassignedStudents) assignStudentToClassGroup(db, user, new Date(user.createdAt));

  for (const group of db.classGroups) {
    if (group.memberIds.length === CLASS_GROUP_CAPACITY && !group.electionId) {
      startDelegateElection(db, group, new Date());
    }
  }
}

