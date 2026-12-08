export type AccountStatus = 'VALIDE' | 'EN_ATTENTE' | 'SUSPENDU';
export type UserRole = 'ETUDIANT_BENEFICIAIRE' | 'ETUDIANT_EXTERNE' | 'SUPERADMIN';

export interface PublicUser {
  id: string;
  nomComplet: string;
  identifiant: string;
  emailFoyer: string;
  role: UserRole;
  statut: AccountStatus;
  classeId: string | null;
  classeNom: string | null;
  bio?: string;
  avatarId: number;
  hasGoogleLinked?: boolean;
  hasPassword?: boolean;
  mustChangePassword?: boolean;
}

export interface SchoolClass {
  id: string;
  nom: string;
  niveau: string;
}

export type CourseResourceType = 'LECON' | 'EXERCICE' | 'EXAMEN' | 'CONCOURS';
export type CourseVisibilityFilter = 'ALL' | 'PRIVATE' | 'PUBLIC';
export type CourseIllustration = 'fractions' | 'equations' | 'mouvement' | 'default' | string;

export interface CourseAsset {
  id: string;
  fileName: string;
  mimeType: string;
  url: string;
  driveFileId?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface Course {
  id: string;
  titre: string;
  matiere: string;
  classeId: string;
  classeNom?: string;
  description: string;
  auteurNom: string;
  anneeScolaire?: string;
  typeRessource?: CourseResourceType;
  chapitre?: string;
  isPublic?: boolean;
  videoId?: string;
  videoTitle?: string;
  videoCredit?: string;
  videoDuration?: string;
  youtubeSearchUrl?: string;
  illustration?: CourseIllustration;
  assets?: CourseAsset[];
  quiz?: QuizQuestion[];
  officialProgramId?: string;
  officialProgramSectionId?: string;
  createdAt?: string;
}

export interface UpdateCourseInput {
  titre: string;
  matiere: string;
  classeId: string;
  description: string;
  anneeScolaire?: string;
  typeRessource?: CourseResourceType;
  chapitre?: string;
  isPublic: boolean;
  videoId?: string;
  videoCredit?: string;
  illustration?: CourseIllustration;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  totalCount?: number;
}

export type CoursePage = CursorPage<Course> & {
  schoolYears?: string[];
  subjects?: string[];
};

export interface CourseListQuery {
  classeId?: string;
  matiere?: string;
  search?: string;
  anneeScolaire?: string;
  typeRessource?: CourseResourceType;
  courseId?: string;
  cursor?: string;
  limit?: number;
}

export interface CompleteCourseInput {
  quizScore?: number;
}

export interface CourseCompletionResult {
  alreadyCompleted: boolean;
  xpEarned: number;
  totalXp?: number;
}

export type StudySessionStatus = 'OUVERTE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE' | 'SUSPENDUE';

export interface StudySession {
  id: string;
  matiere: string;
  theme: string;
  classeIds: string[];
  classeNom: string;
  animateurId: string;
  animateurNom: string;
  dateHeure: string;
  dateFin: string;
  dureeMinutes: number;
  nbPlaces: number;
  inscritsCount: number;
  isInscrit: boolean;
  invitedIds: string[];
  invitationStatus?: 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE';
  statut: StudySessionStatus;
  meetUrl?: string | null;
  meetingError?: string | null;
  participantsVisible?: boolean;
  inscritsDetails?: Array<{ id: string; nomComplet: string; identifiant: string }>;
  averageRating?: number | null;
  feedbackCount?: number;
}

export interface SessionListQuery {
  statut?: string;
  cursor?: string;
  limit?: number;
}

export interface CreateSessionInput {
  matiere: string;
  theme: string;
  classeIds: string[];
  dateHeure: string;
  dateFin: string;
  nbPlaces: number;
}

export type UpdateSessionInput = Partial<CreateSessionInput>;

export interface SessionFeedback {
  id: string;
  auteurNom: string;
  note: number;
  commentaire: string;
  createdAt: string;
}

export interface CreateFeedbackInput {
  note: number;
  commentaire: string;
}

export interface InviteSessionInput {
  inviteAllClass?: boolean;
  userIds?: string[];
}

export interface RespondSessionInvitationInput {
  response: 'ACCEPTEE' | 'REFUSEE';
}

export type ResourceType = 'PDF' | 'OFFICE' | 'VIDEO' | 'AUDIO' | 'NOTE';
export type ResourceVisibility =
  | 'PRIVATE'
  | 'SHARED_WITH_USERS'
  | 'SHARED_WITH_CLASS'
  | 'SHARED_WITH_GROUP'
  | 'PUBLIC_PLATFORM';
export type ResourcePublicationScope = 'NONE' | 'CLASS' | 'GROUP' | 'PLATFORM';
export type ResourcePublicationStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LibraryFolder {
  id: string;
  nom: string;
  parentId: string | null;
  isRoot: boolean;
  isDefault: boolean;
  defaultKey?: 'lessons' | 'exercices' | 'livres' | 'audio' | string;
}

export interface LibraryResource {
  id: string;
  titre: string;
  fileName: string;
  matiere: string;
  type: ResourceType;
  sizeBytes: number;
  folderId: string | null;
  ownerId: string;
  ownerNom: string;
  visibility: ResourceVisibility;
  publicationScope?: ResourcePublicationScope;
  publicationStatus?: ResourcePublicationStatus;
  publicationTargetClassId?: string | null;
  publicationTargetGroupId?: string | null;
  moderatedById?: string | null;
  moderatedAt?: string | null;
  sharedWithIds: string[];
  sharedWithIdentifiants: string[];
  createdAt: string;
}

export interface LibraryResourcesResult {
  rootFolderId: string | null;
  folders: LibraryFolder[];
  folderCounts: Record<string, number>;
  counts: {
    owned: number;
    sharedWithMe: number;
    publicPlatform: number;
  };
  resources: CursorPage<LibraryResource>;
}

export interface LibraryListQuery {
  scope?: 'owned' | 'shared' | 'public' | 'moderation';
  folderId?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

export interface LibraryRecipientOption {
  id: string;
  nomComplet: string;
  identifiant: string;
  classeNom?: string | null;
  avatarId: number;
}

export interface CreateLibraryFolderInput {
  nom: string;
  parentId?: string;
}

export interface UpdateLibraryFolderInput {
  nom?: string;
  parentId?: string;
}

export interface UpdateLibraryResourceInput {
  titre?: string;
  fileName?: string;
  folderId?: string | null;
}

export interface UpdateResourceVisibilityInput {
  visibility: ResourceVisibility;
  sharedWithIdentifiants: string[];
  publicationScope?: ResourcePublicationScope;
}

export interface CommunityComment {
  id: string;
  author: { id: string; nomComplet: string; avatarId: number };
  content: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  groupId: string;
  groupOrdinal: number;
  author: { id: string; nomComplet: string; avatarId: number };
  content: string;
  likeCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export interface CommunityElection {
  id: string;
  groupId: string;
  groupOrdinal: number;
  status: 'OUVERTE' | 'CLOTUREE' | 'EGALITE';
  closesAt: string;
  candidates: Array<{ id: string; nomComplet: string }>;
  hasVoted: boolean;
  winner?: { id: string; nomComplet: string } | null;
  voteCounts?: Record<string, number>;
}

export type AdminPublicationType = 'ANNONCE' | 'LECON' | 'QUIZ' | 'CONCOURS' | 'EVENEMENT';
export type PublicationImageKey = 'COLLABORATION' | 'ORIENTATION';
export type EventFormat = 'EN_LIGNE' | 'PRESENTIEL' | 'HYBRIDE';
export type EventProposalType = 'SALON_ETUDIANT' | 'DECOUVERTE_METIERS' | 'ATELIER_ORIENTATION' | 'AUTRE';

export interface GlobalPublication {
  id: string;
  type: AdminPublicationType;
  titre: string;
  contenu: string;
  classeId?: string | null;
  classeNom?: string | null;
  imageKey?: PublicationImageKey;
  videoId?: string;
  author: { id: string; nomComplet: string; avatarId: number };
  likeCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  createdAt: string;
  eventStartsAt?: string;
  eventPeriod?: string;
  eventFormat?: EventFormat;
  eventLieu?: string;
  isRegisteredForEvent?: boolean;
  eventParticipantCount?: number;
  quiz?: {
    options: string[];
    responseCount: number;
    responseCounts?: number[];
    myAnswerIndex?: number;
    correctAnswerIndex?: number;
  };
  contestGroupScores?: Array<{ ordinal: number; score: number }>;
}

export type CommunityFeedItem =
  | { kind: 'election'; item: CommunityElection }
  | { kind: 'publication'; item: GlobalPublication }
  | { kind: 'post'; item: CommunityPost };

export interface CommunityGroup {
  id: string;
  ordinal: number;
  memberCount: number;
  isMyGroup: boolean;
  delegate?: { id: string; nomComplet: string } | null;
}

export interface ClassCommunity {
  classeId: string;
  classeNom: string;
  currentGroupId: string | null;
  groups: CommunityGroup[];
  currentElection: CommunityElection | null;
  feed: CursorPage<CommunityFeedItem>;
}

export interface CommunityFeedQuery {
  cursor?: string;
  limit?: number;
}

export interface CreateCommunityPostInput {
  content: string;
}

export interface CreateCommunityCommentInput {
  content: string;
}

export interface CreateAdminPublicationInput {
  type: AdminPublicationType;
  titre: string;
  contenu: string;
  classeId?: string;
  imageKey?: string;
  videoId?: string;
  quizOptions?: string[];
  quizCorrectIndex?: number;
  eventStartsAt?: string;
  eventFormat?: EventFormat;
  eventLieu?: string;
}

export interface StudentAssessment {
  id: string;
  titre: string;
  matiere: string;
  classeId: string;
  classeNom: string;
  consigne: string;
  startsAt: string;
  endsAt: string;
  questions: Array<{ enonce: string; options: string[] }>;
  myAttempt?: { score: number; total: number; submittedAt: string } | null;
}

export interface CreateAssessmentInput {
  classeId: string;
  titre: string;
  matiere: string;
  consigne: string;
  startsAt: string;
  endsAt: string;
  questions: Array<{ enonce: string; options: string[]; correctIndex: number }>;
}

export interface EventProposal {
  id: string;
  nomComplet: string;
  email: string;
  organisation?: string;
  titre: string;
  type: EventProposalType;
  format: EventFormat;
  lieu?: string;
  periodeSouhaitee?: string;
  description: string;
  createdAt: string;
  publishedPublicationId?: string | null;
}

export interface CreateEventProposalInput {
  nomComplet: string;
  email: string;
  organisation?: string;
  titre: string;
  type: EventProposalType;
  format: EventFormat;
  lieu?: string;
  periodeSouhaitee?: string;
  description: string;
  engagementBenevole: boolean;
  consentementCoordonnees: boolean;
}

export interface AdminUserListQuery {
  search?: string;
  statut?: AccountStatus;
  cursor?: string;
  limit?: number;
}

export interface CreateBeneficiaryInput {
  nomComplet: string;
  identifiant: string;
  emailFoyer: string;
  password: string;
  confirmationMotDePasse: string;
  classeId: string;
  consentementMineur: boolean;
}

export interface BulletinSummary {
  id: string;
  etudiantNom: string;
  etudiantIdentifiant: string;
  classeNom: string;
  periode: string;
  fingerprint: string;
  createdAt: string;
}

export interface DecryptedBulletin {
  id: string;
  etudiantNom: string;
  etablissement: string;
  classeNom: string;
  periode: string;
  moyenneGenerale: number;
  redoublement: boolean;
  matieresNotes: string;
  appreciation?: string;
  fingerprint: string;
}

export interface BulletinAuditEntry {
  id: string;
  superadminIdentifiant: string;
  etudiantNom: string;
  periode: string;
  accessedAt: string;
}

export type LeaderboardLeague = 'BRONZE' | 'ARGENT' | 'OR' | 'PLATINE' | 'DIAMANT';

export interface LeaderboardQuery {
  scope?: 'classe' | 'global';
  classeId?: string;
}

export interface LeaderboardEntry {
  userId: string;
  nomComplet: string;
  identifiant: string;
  classeNom: string;
  avatarId: number;
  rank: number;
  xp: number;
  weeklyXp: number;
  streakDays: number;
  completedLessons: number;
  league: LeaderboardLeague;
  isCurrentUser?: boolean;
}

export interface LeaderboardResponse {
  classeNom?: string | null;
  entries: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  nextLeague?: { name: LeaderboardLeague; xpRemaining: number } | null;
  promotionCutoffRank?: number;
}

export interface DashboardInsights {
  stats: {
    totalXp: number;
    weeklyXp: number;
    league: LeaderboardLeague;
    rank: number | null;
    totalPeers: number;
    streakDays: number;
    goalsCompleted: number;
    inProgressCourses: number;
    completedCourses: number;
  };
  weakSubjects: Array<{ matiere: string; label: string }>;
  continueLearning: Array<{
    id: string;
    courseId: string;
    title: string;
    subject: string;
    classeNom: string;
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
    estimatedMinutesLeft: number;
  }>;
  recommendedCourses: Array<{
    course: Course;
    priority: 'WEAK_POINT' | 'RECOMMENDED';
    isCompleted: boolean;
    reason: string;
  }>;
  weeklyStreak: Array<{
    isoDate: string;
    dayShort: string;
    dayNumber: number;
    minutes: number;
    xpEarned: number;
    active: boolean;
    isToday: boolean;
  }>;
  currentWeekLabel?: string;
  completedCourseIds: string[];
}

export type ProfileBadgeCategory = 'QUIZ' | 'CONCOURS' | 'EVENEMENT' | 'ELECTION';

export interface ProfileBadge {
  id: string;
  title: string;
  description: string;
  category: ProfileBadgeCategory;
  earnedAt: string;
}

export interface ProfileLearningData {
  bulletins: Array<{
    id: string;
    period: string;
    average: number;
    subjects: Array<{ name: string; score: number }>;
  }>;
  badges: ProfileBadge[];
}

export interface UpdateProfileInput {
  nomComplet: string;
  classeId: string;
  bio: string;
  avatarId: number;
}

export interface UpdatePasswordInput {
  currentPassword?: string;
  newPassword: string;
  confirmationMotDePasse: string;
}

export interface LoginInput {
  identifiant: string;
  password: string;
}

export interface GoogleProfileSetupInput {
  setupToken: string;
  classeId: string;
  nomComplet: string;
  consentementMineur: boolean;
}

export interface OfficialProgramSection {
  id: string;
  matiere: string;
  chapitre: string;
  resume: string;
  objectifs: string[];
  pretest?: QuizQuestion[];
  quiz: QuizQuestion[];
  videoId?: string;
  youtubeSearchUrl: string;
}

export interface OfficialProgramPastPaper {
  title: string;
  subject: string;
  year: number | null;
  kind: 'SUJET' | 'CORRIGE';
  series: string[];
  url: string;
}

export interface OfficialProgram {
  id: string;
  classeId: string;
  classeNom: string;
  niveau: string;
  status: 'EN_ATTENTE' | 'TELECHARGE' | 'INDEXE';
  publicationStatus: 'NON_ANALYSE' | 'BROUILLON' | 'VALIDEE' | 'PUBLIEE';
  sourceUrl?: string | null;
  storagePath: string;
  driveFileId?: string;
  driveOwnerId?: string;
  updatedAt: string;
  error?: string;
  plan?: {
    title: string;
    sections: OfficialProgramSection[];
    annales?: OfficialProgramPastPaper[];
  };
}

export interface OfficialProgramChunk {
  id: string;
  matiere: string;
  content: string;
}

export interface LearningProgress {
  xp: number;
  league: LeaderboardLeague;
  chapters: Array<{
    chapterId: string;
    status: 'VERROUILLE' | 'OUVERT' | 'TERMINE';
    xpEarned: number;
    pretestPassed: boolean;
    notes: string;
  }>;
}

export interface LearningLeaderboardEntry {
  userId: string;
  nomComplet: string;
  identifiant: string;
  weeklyXp: number;
}

export function currentSchoolYear(date = new Date()): string {
  const year = date.getFullYear();
  const startYear = date.getMonth() >= 8 ? year : year - 1;
  return `${startYear}-${startYear + 1}`;
}

export function curriculumReferencesForClass(
  classeNom?: string | null,
): Array<{ title: string; url: string; gradeBand: string }> {
  if (!classeNom) return [];
  const lower = classeNom.toLocaleLowerCase('fr');
  if (/cp|ce1|ce2|cm1|cm2|t1|t2|t3|t4|t5/.test(lower)) {
    return [
      {
        title: 'Programmes et horaires à l’école élémentaire (Éduscol)',
        url: 'https://eduscol.education.fr/83/j-enseigne-au-cycle-2',
        gradeBand: 'Cycle 2 & 3',
      },
    ];
  }
  if (/6|5|4|3/.test(lower)) {
    return [
      {
        title: 'Programmes du collège (Éduscol)',
        url: 'https://eduscol.education.fr/90/j-enseigne-au-cycle-4',
        gradeBand: 'Collège',
      },
    ];
  }
  return [
    {
      title: 'Programmes du lycée général et technologique (Éduscol)',
      url: 'https://eduscol.education.fr/1723/programmes-et-ressources-du-lycee-general-et-technologique',
      gradeBand: 'Lycée',
    },
  ];
}

type SafeParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: Array<{ message: string }> } };

function fail<T>(message: string): SafeParseResult<T> {
  return { success: false, error: { issues: [{ message }] } };
}

function ok<T>(data: T): SafeParseResult<T> {
  return { success: true, data };
}

export const LoginSchema = {
  safeParse(input: Partial<LoginInput>): SafeParseResult<LoginInput> {
    const identifiant = (input.identifiant ?? '').trim();
    const password = input.password ?? '';
    if (identifiant.length < 2) return fail('Veuillez saisir votre identifiant ou email.');
    if (password.length < 4) return fail('Veuillez saisir votre mot de passe.');
    return ok({ identifiant, password });
  },
};

export const GoogleProfileSetupSchema = {
  safeParse(input: Partial<GoogleProfileSetupInput>): SafeParseResult<GoogleProfileSetupInput> {
    const setupToken = (input.setupToken ?? '').trim();
    const classeId = (input.classeId ?? '').trim();
    const nomComplet = (input.nomComplet ?? '').trim();
    const consentementMineur = Boolean(input.consentementMineur);
    if (!setupToken) return fail('Jeton de configuration Google manquant.');
    if (!classeId) return fail('Veuillez choisir votre classe.');
    if (nomComplet.length < 2) return fail('Veuillez saisir votre nom complet.');
    if (!consentementMineur) return fail('Le consentement parental ou personnel est requis.');
    return ok({ setupToken, classeId, nomComplet, consentementMineur });
  },
};

export const CreateEventProposalSchema = {
  safeParse(input: Partial<CreateEventProposalInput>): SafeParseResult<CreateEventProposalInput> {
    const nomComplet = (input.nomComplet ?? '').trim();
    const email = (input.email ?? '').trim();
    const titre = (input.titre ?? '').trim();
    const description = (input.description ?? '').trim();
    if (nomComplet.length < 2) return fail('Veuillez saisir votre nom complet.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Adresse e-mail invalide.');
    if (titre.length < 5) return fail('Le titre doit contenir au moins 5 caractères.');
    if (description.length < 20) return fail('La description doit contenir au moins 20 caractères.');
    if (!input.engagementBenevole) return fail('Veuillez confirmer votre engagement bénévole ou partenaire.');
    if (!input.consentementCoordonnees) return fail('Veuillez accepter l’utilisation de vos coordonnées pour cette demande.');
    return ok({
      nomComplet,
      email,
      organisation: input.organisation?.trim() || undefined,
      titre,
      type: input.type ?? 'SALON_ETUDIANT',
      format: input.format ?? 'EN_LIGNE',
      lieu: input.lieu?.trim() || undefined,
      periodeSouhaitee: input.periodeSouhaitee?.trim() || undefined,
      description,
      engagementBenevole: true,
      consentementCoordonnees: true,
    });
  },
};

export const CreateAssessmentSchema = {
  safeParse(input: Partial<CreateAssessmentInput>): SafeParseResult<CreateAssessmentInput> {
    const classeId = (input.classeId ?? '').trim();
    const titre = (input.titre ?? '').trim();
    const matiere = (input.matiere ?? '').trim();
    const consigne = (input.consigne ?? '').trim();
    const startsAt = input.startsAt ?? '';
    const endsAt = input.endsAt ?? '';
    const questions = input.questions ?? [];
    if (!classeId) return fail('Veuillez choisir une classe.');
    if (titre.length < 4) return fail('Le titre de l’examen doit contenir au moins 4 caractères.');
    if (matiere.length < 2) return fail('Veuillez indiquer la matière.');
    if (consigne.length < 10) return fail('La consigne doit contenir au moins 10 caractères.');
    if (!startsAt || !endsAt || Date.parse(endsAt) <= Date.parse(startsAt)) {
      return fail('La date de clôture doit être postérieure à l’ouverture.');
    }
    if (questions.length === 0) return fail('Ajoutez au moins une question.');
    for (const q of questions) {
      if ((q.enonce ?? '').trim().length < 5) return fail('Chaque énoncé doit contenir au moins 5 caractères.');
      if (!q.options || q.options.some((o) => !o.trim())) return fail('Complétez toutes les réponses proposées.');
    }
    return ok({ classeId, titre, matiere, consigne, startsAt, endsAt, questions });
  },
};

export const CreateBeneficiarySchema = {
  safeParse(input: Partial<CreateBeneficiaryInput>): SafeParseResult<CreateBeneficiaryInput> {
    const nomComplet = (input.nomComplet ?? '').trim();
    const identifiant = (input.identifiant ?? '').trim();
    const emailFoyer = (input.emailFoyer ?? '').trim();
    const password = input.password ?? '';
    const confirmationMotDePasse = input.confirmationMotDePasse ?? '';
    const classeId = (input.classeId ?? '').trim();
    const consentementMineur = Boolean(input.consentementMineur);
    if (nomComplet.length < 2) return fail('Veuillez saisir le nom complet.');
    if (identifiant.length < 3) return fail('L’identifiant doit contenir au moins 3 caractères.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailFoyer)) return fail('Email du foyer invalide.');
    if (password.length < 12) return fail('Le mot de passe initial doit contenir au moins 12 caractères.');
    if (password !== confirmationMotDePasse) return fail('Les mots de passe ne correspondent pas.');
    if (!classeId) return fail('Veuillez choisir une classe.');
    if (!consentementMineur) return fail('Le consentement du bénéficiaire ou de son représentant légal est requis.');
    return ok({
      nomComplet,
      identifiant,
      emailFoyer,
      password,
      confirmationMotDePasse,
      classeId,
      consentementMineur,
    });
  },
};

export const CreateAdminPublicationSchema = {
  safeParse(input: Partial<CreateAdminPublicationInput>): SafeParseResult<CreateAdminPublicationInput> {
    const type = input.type ?? 'ANNONCE';
    const titre = (input.titre ?? '').trim();
    const contenu = (input.contenu ?? '').trim();
    if (titre.length < 4) return fail('Le titre doit contenir au moins 4 caractères.');
    if (contenu.length < 10) return fail('Le contenu doit contenir au moins 10 caractères.');
    if ((type === 'QUIZ' || type === 'CONCOURS') && (!input.quizOptions || input.quizOptions.length < 2)) {
      return fail('Proposez au moins 2 réponses pour un quiz ou un concours.');
    }
    return ok({
      type,
      titre,
      contenu,
      ...(input.classeId ? { classeId: input.classeId } : {}),
      ...(input.imageKey ? { imageKey: input.imageKey } : {}),
      ...(input.videoId ? { videoId: input.videoId } : {}),
      ...(input.quizOptions ? { quizOptions: input.quizOptions } : {}),
      ...(input.quizCorrectIndex !== undefined ? { quizCorrectIndex: input.quizCorrectIndex } : {}),
      ...(input.eventStartsAt ? { eventStartsAt: input.eventStartsAt } : {}),
      ...(input.eventFormat ? { eventFormat: input.eventFormat } : {}),
      ...(input.eventLieu ? { eventLieu: input.eventLieu } : {}),
    });
  },
};

export const CreateLibraryFolderSchema = {
  safeParse(input: Partial<CreateLibraryFolderInput>): SafeParseResult<CreateLibraryFolderInput> {
    const nom = (input.nom ?? '').trim();
    if (!nom || nom.length > 60) return fail('Le nom du dossier doit contenir entre 1 et 60 caractères.');
    return ok({ nom, ...(input.parentId ? { parentId: input.parentId } : {}) });
  },
};

export const UpdateLibraryFolderSchema = {
  safeParse(input: Partial<UpdateLibraryFolderInput>): SafeParseResult<UpdateLibraryFolderInput> {
    const nom = input.nom !== undefined ? input.nom.trim() : undefined;
    if (nom !== undefined && (!nom || nom.length > 60)) {
      return fail('Le nom du dossier doit contenir entre 1 et 60 caractères.');
    }
    return ok({ ...(nom !== undefined ? { nom } : {}), ...(input.parentId !== undefined ? { parentId: input.parentId } : {}) });
  },
};

export const UpdateLibraryResourceSchema = {
  safeParse(input: Partial<UpdateLibraryResourceInput>): SafeParseResult<UpdateLibraryResourceInput> {
    const titre = input.titre !== undefined ? input.titre.trim() : undefined;
    const fileName = input.fileName !== undefined ? input.fileName.trim() : undefined;
    if (titre !== undefined && titre.length < 2) return fail('Le titre doit contenir au moins 2 caractères.');
    if (fileName !== undefined && !fileName) return fail('Le nom du fichier est requis.');
    return ok({
      ...(titre !== undefined ? { titre } : {}),
      ...(fileName !== undefined ? { fileName } : {}),
      ...(input.folderId !== undefined ? { folderId: input.folderId } : {}),
    });
  },
};

export const UpdatePasswordSchema = {
  safeParse(input: Partial<UpdatePasswordInput>): SafeParseResult<UpdatePasswordInput> {
    const newPassword = input.newPassword ?? '';
    const confirmationMotDePasse = input.confirmationMotDePasse ?? '';
    if (newPassword.length < 12) return fail('Le nouveau mot de passe doit contenir au moins 12 caractères.');
    if (newPassword !== confirmationMotDePasse) return fail('La confirmation du mot de passe ne correspond pas.');
    return ok({
      ...(input.currentPassword !== undefined ? { currentPassword: input.currentPassword } : {}),
      newPassword,
      confirmationMotDePasse,
    });
  },
};
