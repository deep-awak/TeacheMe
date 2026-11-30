import type { AccountStatus, BulletinAuditEntry, Course, ClassGroup, DelegateElection, LibraryResource, LibraryFolder, EventProposal, EventFormat, AdminPublicationType, ProfileBadge, PublicationImageKey, SchoolClass, SessionFeedback, SessionStatus, StoredCommunityComment, StoredCommunityPost, UserRole, StudentAssessmentQuestion, OfficialProgram, OfficialProgramChunk, LearningProgress } from '@teachme/shared';

export type StoredUser = {
  id: string;
  identifiant: string;
  emailFoyer: string;
  nomComplet: string;
  passwordHash: string;
  role: UserRole;
  statut: AccountStatus;
  classeId: string | null;
  bio: string;
  avatarId?: number;
  driveRootFolderId?: string | null;
  driveDefaultFoldersInitialized?: boolean;
  createdAt: string;
  emailVerifiedAt?: string | null;
  emailVerificationTokenHash?: string | null;
  emailVerificationExpiresAt?: string | null;
  requiresPasswordSetup?: boolean;
  requiresEmailVerification?: boolean;
  googleSub?: string | null;
  pendingPasswordValidation?: boolean;
};

export type StoredResource = Omit<LibraryResource, 'ownerNom' | 'sharedWithIdentifiants'> & {
  storageKey: string;
};

export type StoredSession = {
  id: string;
  animateurId: string;
  classeId: string;
  classeIds?: string[];
  matiere: string;
  theme: string;
  dateHeure: string;
  dateFin?: string;
  dureeMinutes: number;
  nbPlaces: number;
  statut: SessionStatus;
  inscritsIds: string[];
  selectionnesIds: string[];
  invitedIds?: string[];
  acceptedInviteIds?: string[];
  declinedInviteIds?: string[];
  createdAt: string;
};

export type StoredBulletin = {
  id: string;
  etudiantId: string;
  periode: string;
  encryptedPayload: string;
  fingerprint: string;
  attachmentStorageKey: string | null;
  attachmentName: string | null;
  profileSummaryConsent?: boolean;
  createdAt: string;
};

export type StoredGlobalPublication = {
  id: string;
  authorId: string;
  type: AdminPublicationType;
  classeId?: string | null;
  titre: string;
  contenu: string;
  createdAt: string;
  imageKey?: PublicationImageKey;
  videoId?: string;
  eventStartsAt?: string | null;
  eventFormat?: EventFormat | null;
  eventLieu?: string | null;
  eventPeriod?: string | null;
  quizOptions?: string[];
  quizCorrectIndex?: number | null;
  quizResponses: Array<{ userId: string; optionIndex: number; answeredAt: string }>;
  eventParticipantIds?: string[];
  likedByIds: string[];
  comments: StoredCommunityComment[];
};

export type StoredProfileBadge = ProfileBadge & {
  userId: string;
};

export type StoredAssessment = {
  id: string;
  classeId: string;
  titre: string;
  matiere: string;
  consigne: string;
  startsAt: string;
  endsAt: string;
  questions: Array<StudentAssessmentQuestion & { correctIndex: number }>;
  attempts: Array<{
    userId: string;
    submittedAt: string;
    answers: number[];
    score: number;
  }>;
  createdAt: string;
};

export type StoredCourseCompletion = {
  id: string;
  userId: string;
  courseId: string;
  quizScore?: number;
  minutesSpent: number;
  xpEarned: number;
  completedAt: string;
};

export type TeachMeDatabase = {
  users: StoredUser[];
  classes: SchoolClass[];
  courses: Course[];
  resources: StoredResource[];
  libraryFolders: LibraryFolder[];
  sessions: StoredSession[];
  feedbacks: SessionFeedback[];
  bulletins: StoredBulletin[];
  bulletinAudits: BulletinAuditEntry[];
  eventProposals: EventProposal[];
  classGroups: ClassGroup[];
  communityPosts: StoredCommunityPost[];
  globalPublications: StoredGlobalPublication[];
  delegateElections: DelegateElection[];
  profileBadges: StoredProfileBadge[];
  assessments: StoredAssessment[];
  officialPrograms: OfficialProgram[];
  officialProgramChunks: OfficialProgramChunk[];
  learningProgress: Array<LearningProgress & { userId: string }>;
  courseCompletions: StoredCourseCompletion[];
};

export type DataStore = {
  read: () => Promise<TeachMeDatabase>;
  update: <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T) => Promise<T>;
  close: () => Promise<void>;
};

export type PrismaDataStoreDependencies = {
  databaseUrl: string;
};
