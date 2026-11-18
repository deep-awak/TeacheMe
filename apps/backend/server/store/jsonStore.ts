import crypto from 'node:crypto';
import type {
  AccountStatus,
  BulletinAuditEntry,
  Course,
  ClassGroup,
  DelegateElection,
  LibraryResource,
  LibraryFolder,
  CourseIllustration,
  EventProposal,
  EventFormat,
  AdminPublicationType,
  ProfileBadge,
  PublicationImageKey,
  SchoolClass,
  SessionFeedback,
  SessionStatus,
  StoredCommunityComment,
  StoredCommunityPost,
  UserRole,
} from '../../../frontend/src/shared/schemas.js';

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
  createdAt: string;
  emailVerifiedAt?: string | null;
  emailVerificationTokenHash?: string | null;
  emailVerificationExpiresAt?: string | null;
  requiresPasswordSetup?: boolean;
  requiresEmailVerification?: boolean;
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
};

export type DataStore = {
  read: () => Promise<TeachMeDatabase>;
  update: <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T) => Promise<T>;
  close: () => Promise<void>;
};

const defaultClassDefinitions = [
  { id: 'cls-primaire-cp', nom: 'CP', niveau: 'Primaire' },
  { id: 'cls-primaire-ce1', nom: 'CE1', niveau: 'Primaire' },
  { id: 'cls-primaire-ce2', nom: 'CE2', niveau: 'Primaire' },
  { id: 'cls-primaire-cm1', nom: 'CM1', niveau: 'Primaire' },
  { id: 'cls-primaire-cm2', nom: 'CM2', niveau: 'Primaire' },
  { id: 'cls-college-6e', nom: '6e', niveau: 'Collège' },
  { id: 'cls-college-5e', nom: '5e', niveau: 'Collège' },
  { id: 'cls-college-4e', nom: '4e', niveau: 'Collège' },
  { id: 'cls-college-3e', nom: '3e', niveau: 'Collège' },
  { id: 'cls-lycee-seconde', nom: 'Seconde', niveau: 'Lycée' },
  { id: 'cls-lycee-premiere', nom: 'Première', niveau: 'Lycée' },
  { id: 'cls-lycee-terminale', nom: 'Terminale', niveau: 'Lycée' },
] as const;

export function ensureDefaultSchoolClasses(db: TeachMeDatabase): void {
  const normalize = (value: string) => value.trim().toLocaleLowerCase('fr');
  for (const definition of defaultClassDefinitions) {
    const alreadyExists = db.classes.some(
      (schoolClass) =>
        schoolClass.id === definition.id ||
        (normalize(schoolClass.nom) === normalize(definition.nom) &&
          normalize(schoolClass.niveau) === normalize(definition.niveau)),
    );
    if (!alreadyExists) {
      db.classes.push({ ...definition, createdAt: new Date().toISOString() });
    }
  }
}

export function ensureDefaultPublicCourses(db: TeachMeDatabase): void {
  const defaultCourses: Array<{
    id: string;
    titre: string;
    matiere: string;
    classeId: string;
    classeNom: string;
    description: string;
    videoId: string;
    videoCredit: string;
    illustration: CourseIllustration;
  }> = [
    {
      id: 'course-public-fractions-cm2',
      titre: 'Fractions simples et nombres décimaux',
      matiere: 'Mathématiques',
      classeId: 'cls-primaire-cm2',
      classeNom: 'CM2',
      description: 'Découvre comment lire, représenter et comparer des fractions, puis fais le lien avec les nombres décimaux.',
      videoId: 'sCouWwl0wBw',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'fractions',
    },
    {
      id: 'course-public-equations-3e',
      titre: 'Les équations du premier degré',
      matiere: 'Mathématiques',
      classeId: 'cls-college-3e',
      classeNom: '3e',
      description: 'Apprends à résoudre une équation simple et à vérifier si une valeur est bien une solution.',
      videoId: 'XjljdgMLlRU',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'equations',
    },
    {
      id: 'course-public-projectile-seconde',
      titre: 'Le mouvement d’un projectile',
      matiere: 'Physique',
      classeId: 'cls-lycee-seconde',
      classeNom: 'Seconde',
      description: 'Observe le mouvement d’un projectile et comprends le rôle de sa vitesse initiale horizontale.',
      videoId: 'LxNL71rsZjY',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'mouvement',
    },
  ];

  const now = new Date().toISOString();
  for (const course of defaultCourses) {
    const existing = db.courses.find((candidate) => candidate.id === course.id);
    if (existing) {
      existing.videoId ??= course.videoId;
      existing.videoCredit ??= course.videoCredit;
      existing.illustration ??= course.illustration;
      continue;
    }
    db.courses.push({
      ...course,
      auteurNom: 'Khan Academy Francophone',
      createdAt: now,
      isPublic: true,
    });
  }
}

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

export function ensureDefaultLibraryFolders(db: TeachMeDatabase): void {
  db.libraryFolders ??= [];
  db.resources ??= [];
  const defaults = [
    { key: 'cours', nom: 'Cours' },
    { key: 'exercices', nom: 'Exercices' },
    { key: 'documents', nom: 'Documents' },
  ];

  for (const user of db.users) {
    for (const folder of defaults) {
      const alreadyExists = db.libraryFolders.some(
        (candidate) =>
          candidate.ownerId === user.id &&
          candidate.nom.trim().toLocaleLowerCase('fr') === folder.nom.toLocaleLowerCase('fr'),
      );
      if (!alreadyExists) {
        db.libraryFolders.push({
          id: `folder-default-${user.id}-${folder.key}`,
          ownerId: user.id,
          nom: folder.nom,
          isDefault: true,
          createdAt: user.createdAt,
        });
      }
    }

    const documentsFolder = db.libraryFolders.find(
      (folder) =>
        folder.ownerId === user.id &&
        folder.nom.trim().toLocaleLowerCase('fr') === 'documents',
    );
    if (documentsFolder) {
      for (const resource of db.resources) {
        if (resource.ownerId === user.id && !resource.folderId) {
          resource.folderId = documentsFolder.id;
        }
      }
    }
  }
}

export function createEmptyTeachMeDatabase(): TeachMeDatabase {
  const database: TeachMeDatabase = {
    users: [],
    classes: [],
    courses: [],
    resources: [],
    libraryFolders: [],
    sessions: [],
    feedbacks: [],
    bulletins: [],
    bulletinAudits: [],
    eventProposals: [],
    classGroups: [],
    communityPosts: [],
    globalPublications: [],
    delegateElections: [],
    profileBadges: [],
  };
  ensureDefaultSchoolClasses(database);
  ensureDefaultPublicCourses(database);
  ensureDefaultLibraryFolders(database);
  return database;
}
