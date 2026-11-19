import type { AdminPublicationType, EventFormat, PublicationImageKey } from './community-schemas.js';
import type { CursorPage, CursorPageRequest } from './common.js';

export type ClassGroup = {
  id: string;
  classeId: string;
  ordinal: number;
  memberIds: string[];
  delegateId: string | null;
  electionId: string | null;
  createdAt: string;
};

export type StoredCommunityComment = {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
};

export type StoredCommunityPost = {
  id: string;
  groupId: string;
  authorId: string;
  content: string;
  likedByIds: string[];
  comments: StoredCommunityComment[];
  createdAt: string;
};

export type DelegateElectionStatus = 'OUVERTE' | 'CLOTUREE' | 'EGALITE';

export type DelegateElection = {
  id: string;
  groupId: string;
  candidateIds: string[];
  votedUserIds: string[];
  voteCounts: Record<string, number>;
  startedAt: string;
  closesAt: string;
  status: DelegateElectionStatus;
  winnerId: string | null;
};

export type CommunityPerson = {
  id: string;
  nomComplet: string;
  avatarId: number;
};

export type CommunityGroupSummary = {
  id: string;
  classeId: string;
  classeNom: string;
  ordinal: number;
  memberCount: number;
  isMyGroup: boolean;
  delegate: CommunityPerson | null;
};

export type CommunityComment = {
  id: string;
  author: CommunityPerson;
  content: string;
  createdAt: string;
};

export type CommunityPost = {
  id: string;
  groupId: string;
  groupOrdinal: number;
  author: CommunityPerson;
  content: string;
  likeCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  createdAt: string;
};

export type GlobalPublication = {
  id: string;
  type: AdminPublicationType;
  classeId?: string | null;
  classeNom?: string | null;
  titre: string;
  contenu: string;
  author: CommunityPerson;
  createdAt: string;
  imageKey?: PublicationImageKey;
  videoId?: string;
  eventStartsAt?: string | null;
  eventFormat?: EventFormat | null;
  eventLieu?: string | null;
  eventPeriod?: string | null;
  likeCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  eventParticipantCount?: number;
  isRegisteredForEvent?: boolean;
  contestGroupScores?: Array<{ ordinal: number; score: number }>;
  quiz?: {
    options: string[];
    responseCount: number;
    myAnswerIndex?: number;
    correctAnswerIndex?: number;
    responseCounts?: number[];
  };
};

export type CommunityElection = {
  id: string;
  groupId: string;
  groupOrdinal: number;
  startedAt: string;
  closesAt: string;
  status: DelegateElectionStatus;
  candidates: CommunityPerson[];
  hasVoted: boolean;
  winner: CommunityPerson | null;
  voteCounts?: Record<string, number>;
};

export type ClassCommunityFeedItem =
  | { id: string; createdAt: string; kind: 'election'; item: CommunityElection }
  | { id: string; createdAt: string; kind: 'post'; item: CommunityPost }
  | { id: string; createdAt: string; kind: 'publication'; item: GlobalPublication };

export type CommunityFeedQuery = CursorPageRequest & {
  kind?: ClassCommunityFeedItem['kind'];
  search?: string;
};

export type ClassCommunity = {
  classeNom: string;
  currentGroupId: string | null;
  groups: CommunityGroupSummary[];
  currentElection: CommunityElection | null;
  feed: CursorPage<ClassCommunityFeedItem>;
};

