import { z } from 'zod';

export const UserRoleSchema = z.enum(['SUPERADMIN', 'ETUDIANT_BENEFICIAIRE', 'ETUDIANT_EXTERNE']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AccountStatusSchema = z.enum(['EN_ATTENTE', 'VALIDE', 'SUSPENDU']);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const ResourceTypeSchema = z.enum(['PDF', 'OFFICE', 'VIDEO', 'NOTE']);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

export const SessionStatusSchema = z.enum(['OUVERTE', 'TIRAGE_EFFECTUE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

const RegistrationIdentitySchema = z.object({
  identifiant: z
    .string()
    .trim()
    .min(3, 'L’identifiant doit contenir au moins 3 caractères')
    .max(40, 'Identifiant trop long')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Lettres, chiffres, points, tirets uniquement'),
  emailFoyer: z.string().trim().toLowerCase().email('Adresse email invalide').max(254),
  nomComplet: z.string().trim().min(2, 'Nom complet requis').max(80),
  classeId: z.string().min(1, 'Veuillez choisir une classe'),
  consentementMineur: z.boolean().refine((v) => v === true, {
    message: 'Le consentement parental ou personnel est requis',
  }),
});
export const RegisterSchema = RegistrationIdentitySchema.extend({
  password: z.string().min(12, 'Le mot de passe doit contenir au moins 12 caractères').max(128),
  confirmationMotDePasse: z.string().min(1, 'Veuillez confirmer le mot de passe'),
}).refine((value) => value.password === value.confirmationMotDePasse, {
  path: ['confirmationMotDePasse'],
  message: 'Les deux mots de passe ne correspondent pas.',
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const CreateBeneficiarySchema = z.object({
  identifiant: RegistrationIdentitySchema.shape.identifiant,
  emailFoyer: RegistrationIdentitySchema.shape.emailFoyer,
  nomComplet: RegistrationIdentitySchema.shape.nomComplet,
  classeId: RegistrationIdentitySchema.shape.classeId,
  consentementMineur: RegistrationIdentitySchema.shape.consentementMineur,
});
export type CreateBeneficiaryInput = z.infer<typeof CreateBeneficiarySchema>;

export const LoginSchema = z.object({
  identifiant: z.string().trim().min(1, 'Identifiant requis').max(40),
  password: z.string().min(1, 'Mot de passe requis').max(128),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const VerifyEmailSchema = z.object({
  token: z.string().length(43, 'Lien de vérification invalide').regex(/^[A-Za-z0-9_-]+$/),
  password: z.string().min(12, 'Le mot de passe doit contenir au moins 12 caractères').max(128),
});
export type VerifyEmailInput = z.infer<typeof VerifyEmailSchema>;

export const ResendVerificationSchema = z.object({
  email: z.string().trim().toLowerCase().email('Adresse email invalide').max(254),
});
export type ResendVerificationInput = z.infer<typeof ResendVerificationSchema>;

export const UpdateProfileSchema = z.object({
  nomComplet: z.string().trim().min(2).max(80),
  classeId: z.string().min(1),
  bio: z.string().trim().max(280).optional(),
  avatarId: z.number().int().min(0).max(23).optional(),
});
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export const CreateClassSchema = z.object({
  nom: z.string().trim().min(2, 'Nom de classe requis').max(50),
  niveau: z.string().trim().min(2, 'Niveau requis').max(40),
});

export const CreateCourseSchema = z.object({
  titre: z.string().trim().min(3, 'Titre requis').max(100),
  matiere: z.string().trim().min(2, 'Matière requise').max(60),
  classeId: z.string().min(1, 'Classe requise'),
  description: z.string().trim().min(5, 'Description requise').max(400),
  isPublic: z.boolean().default(false),
  videoId: z.string().trim().regex(/^[A-Za-z0-9_-]{11}$/, 'Identifiant YouTube invalide').optional(),
  videoCredit: z.string().trim().max(80).optional(),
  illustration: z.enum(['fractions', 'equations', 'mouvement']).optional(),
});

export const ShareResourceSchema = z.object({
  destinataireIdentifiant: z.string().trim().min(2, 'Identifiant du destinataire requis'),
});

export const CreateLibraryFolderSchema = z.object({
  nom: z.string().trim().min(2, 'Le nom du dossier doit contenir au moins 2 caractères.').max(50),
});
export type CreateLibraryFolderInput = z.infer<typeof CreateLibraryFolderSchema>;

export const MoveLibraryResourceSchema = z.object({
  folderId: z.string().min(1).nullable(),
});

const SessionDateTimeSchema = z.string().min(1, 'Date et heure requises').refine(
  (value) => Number.isFinite(Date.parse(value)),
  'Date et heure invalides',
);

export const CreateSessionSchema = z.object({
  matiere: z.string().trim().min(2, 'Matière requise').max(60),
  theme: z.string().trim().min(4, 'Thème requis').max(140),
  classeIds: z.array(z.string().min(1)).min(1).optional(),
  classeId: z.string().min(1).optional(),
  dateHeure: SessionDateTimeSchema,
  dateFin: SessionDateTimeSchema.optional(),
  dureeMinutes: z.coerce.number().int().min(15).max(180).default(60),
  nbPlaces: z.coerce.number().int().min(5, 'Minimum 5 places').max(10, 'Maximum 10 places').default(5),
}).refine((value) => Boolean(value.classeIds?.length || value.classeId), {
  path: ['classeIds'],
  message: 'Veuillez choisir au moins une classe cible.',
}).transform((value) => {
  const start = Date.parse(value.dateHeure);
  const end = value.dateFin
    ? Date.parse(value.dateFin)
    : start + value.dureeMinutes * 60_000;
  return {
    matiere: value.matiere,
    theme: value.theme,
    classeIds: value.classeIds ?? (value.classeId ? [value.classeId] : []),
    dateHeure: new Date(start).toISOString(),
    dateFin: new Date(end).toISOString(),
    nbPlaces: value.nbPlaces,
  };
}).superRefine((value, context) => {
  const durationMinutes = (Date.parse(value.dateFin) - Date.parse(value.dateHeure)) / 60_000;
  if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 180) {
    context.addIssue({
      code: 'custom',
      path: ['dateFin'],
      message: 'La durée doit être comprise entre 15 et 180 minutes.',
    });
  }
  if (new Set(value.classeIds).size !== value.classeIds.length) {
    context.addIssue({
      code: 'custom',
      path: ['classeIds'],
      message: 'Une classe ne peut être sélectionnée qu’une seule fois.',
    });
  }
});
export type CreateSessionInput = z.infer<typeof CreateSessionSchema>;

export const CreateFeedbackSchema = z.object({
  note: z.coerce.number().int().min(1).max(5),
  commentaire: z.string().trim().min(5, 'Merci d’écrire un bref retour (min. 5 caractères)').max(500),
});
export type CreateFeedbackInput = z.infer<typeof CreateFeedbackSchema>;

export const EventProposalTypeSchema = z.enum([
  'SALON_ETUDIANT',
  'DECOUVERTE_METIERS',
  'ATELIER_ORIENTATION',
  'AUTRE',
]);
export type EventProposalType = z.infer<typeof EventProposalTypeSchema>;

export const EventFormatSchema = z.enum(['EN_LIGNE', 'PRESENTIEL', 'HYBRIDE']);
export type EventFormat = z.infer<typeof EventFormatSchema>;

export const AdminPublicationTypeSchema = z.enum(['ANNONCE', 'LECON', 'QUIZ', 'CONCOURS', 'EVENEMENT']);
export type AdminPublicationType = z.infer<typeof AdminPublicationTypeSchema>;

export const PublicationImageKeySchema = z.enum(['COLLABORATION', 'ORIENTATION']);
export type PublicationImageKey = z.infer<typeof PublicationImageKeySchema>;

export const CreateAdminPublicationSchema = z.object({
  type: AdminPublicationTypeSchema,
  titre: z.string().trim().min(4, 'Titre trop court').max(120),
  contenu: z.string().trim().min(10, 'Le contenu doit contenir au moins 10 caractères').max(4000),
  imageKey: PublicationImageKeySchema.optional(),
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'Identifiant YouTube invalide').optional(),
  quizOptions: z.array(z.string().trim().min(1).max(160)).max(6).optional(),
  quizCorrectIndex: z.coerce.number().int().min(0).optional(),
  eventStartsAt: z.string().datetime().optional(),
  eventFormat: EventFormatSchema.optional(),
  eventLieu: z.string().trim().max(120).optional(),
}).superRefine((value, context) => {
  if (value.type === 'QUIZ' || value.type === 'CONCOURS') {
    if (!value.quizOptions || value.quizOptions.length < 2) {
      context.addIssue({
        code: 'custom',
        path: ['quizOptions'],
        message: 'Un quiz doit proposer au moins deux réponses.',
      });
    } else if (
      value.quizCorrectIndex === undefined ||
      value.quizCorrectIndex >= value.quizOptions.length
    ) {
      context.addIssue({
        code: 'custom',
        path: ['quizCorrectIndex'],
        message: 'Choisissez la bonne réponse du quiz.',
      });
    }
  }
});
export type CreateAdminPublicationInput = z.infer<typeof CreateAdminPublicationSchema>;

export const CreateEventProposalSchema = z.object({
  nomComplet: z.string().trim().min(2, 'Nom complet requis').max(80),
  email: z.string().trim().toLowerCase().email('Adresse email invalide').max(254),
  organisation: z.string().trim().max(100).optional(),
  titre: z.string().trim().min(5, 'Donnez un titre à votre proposition').max(120),
  type: EventProposalTypeSchema,
  format: EventFormatSchema,
  lieu: z.string().trim().max(100).optional(),
  periodeSouhaitee: z.string().trim().max(80).optional(),
  description: z.string().trim().min(20, 'Décrivez votre idée en au moins 20 caractères').max(1200),
  engagementBenevole: z.boolean().refine((value) => value, {
    message: 'Veuillez confirmer votre engagement bénévole ou partenaire.',
  }),
  consentementCoordonnees: z.boolean().refine((value) => value, {
    message: 'Votre accord pour transmettre ces coordonnées à l’équipe est requis.',
  }),
});
export type CreateEventProposalInput = z.infer<typeof CreateEventProposalSchema>;

export type EventProposal = CreateEventProposalInput & {
  id: string;
  createdAt: string;
  publishedAt?: string | null;
  publishedPublicationId?: string | null;
};

export const DepositBulletinSchema = z.object({
  periode: z.string().trim().min(2, 'Période requise (ex: Trimestre 1 2026)').max(60),
  etablissement: z.string().trim().min(2, 'Établissement requis').max(100),
  moyenneGenerale: z.coerce.number().min(0).max(20),
  redoublement: z.boolean().default(false),
  matieresNotes: z.string().trim().min(4, 'Détail des notes requis').max(1200),
  appreciation: z.string().trim().max(500).optional(),
  consentementChiffrement: z.boolean().refine((v) => v === true, {
    message: 'Le consentement pour le chiffrement et la lecture par le responsable ONG est requis',
  }),
  consentementProfil: z.boolean().default(false),
});
export type DepositBulletinInput = z.infer<typeof DepositBulletinSchema>;

export type PublicUser = {
  id: string;
  identifiant: string;
  emailFoyer: string;
  nomComplet: string;
  role: UserRole;
  statut: AccountStatus;
  classeId: string | null;
  classeNom: string | null;
  bio: string;
  avatarId: number;
  createdAt: string;
  emailVerified: boolean;
  emailVerificationRequired?: boolean;
};

export type SchoolClass = {
  id: string;
  nom: string;
  niveau: string;
  createdAt: string;
};

export const CreateCommunityPostSchema = z.object({
  content: z.string().trim().min(2, 'Écrivez au moins 2 caractères.').max(2000),
});
export type CreateCommunityPostInput = z.infer<typeof CreateCommunityPostSchema>;

export const CreateCommunityCommentSchema = z.object({
  content: z.string().trim().min(1, 'Écrivez un commentaire.').max(500),
});
export type CreateCommunityCommentInput = z.infer<typeof CreateCommunityCommentSchema>;

export const CreateDelegateVoteSchema = z.object({
  candidateId: z.string().min(1),
});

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

export type ClassCommunity = {
  classeNom: string;
  currentGroupId: string | null;
  groups: CommunityGroupSummary[];
  posts: CommunityPost[];
  globalPublications: GlobalPublication[];
  elections: CommunityElection[];
};

export const CourseIllustrationSchema = z.enum(['fractions', 'equations', 'mouvement']);
export type CourseIllustration = z.infer<typeof CourseIllustrationSchema>;

export type Course = {
  id: string;
  titre: string;
  matiere: string;
  classeId: string;
  classeNom?: string;
  description: string;
  auteurNom: string;
  createdAt: string;
  isPublic: boolean;
  videoId?: string;
  videoCredit?: string;
  illustration?: CourseIllustration;
};

export type LibraryResource = {
  id: string;
  titre: string;
  matiere: string;
  type: ResourceType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  ownerId: string;
  ownerNom: string;
  sharedWithIds: string[];
  sharedWithIdentifiants: string[];
  folderId: string | null;
  courseId: string | null;
  createdAt: string;
};

export type LibraryFolder = {
  id: string;
  ownerId: string;
  nom: string;
  isDefault: boolean;
  createdAt: string;
};

export type StudySession = {
  id: string;
  animateurId: string;
  animateurNom: string;
  animateurIdentifiant: string;
  classeId: string;
  classeIds: string[];
  classeNom: string;
  classeNoms: string[];
  matiere: string;
  theme: string;
  dateHeure: string;
  dateFin: string;
  dureeMinutes: number;
  nbPlaces: number;
  statut: SessionStatus;
  inscritsIds: string[];
  selectionnesIds: string[];
  inscritsCount: number;
  selectionnesCount: number;
  isInscrit: boolean;
  isSelectionne: boolean;
  participantsVisible: boolean;
  inscritsDetails?: Array<{ id: string; nomComplet: string; identifiant: string; selectionne: boolean }>;
  feedbackCount?: number;
  averageRating?: number | null;
  createdAt: string;
};

export type DemoElectionSummary = {
  id: string;
  className: string;
  groupOrdinal: number;
  memberCount: number;
  status: DelegateElectionStatus;
  closesAt: string;
  winnerName: string | null;
};

export type DemoOverview = {
  enabled: boolean;
  sessions: StudySession[];
  elections: DemoElectionSummary[];
};

export type SessionFeedback = {
  id: string;
  sessionId: string;
  auteurId: string;
  auteurNom: string;
  animateurId: string;
  note: number;
  commentaire: string;
  createdAt: string;
};

export type BulletinSummary = {
  id: string;
  etudiantId: string;
  etudiantNom: string;
  etudiantIdentifiant: string;
  classeNom: string;
  periode: string;
  fingerprint: string;
  hasAttachment: boolean;
  attachmentName: string | null;
  createdAt: string;
};

export type DecryptedBulletin = BulletinSummary & {
  etablissement: string;
  moyenneGenerale: number;
  redoublement: boolean;
  matieresNotes: string;
  appreciation: string;
};

export type ProfileBadgeCategory = 'QUIZ' | 'CONCOURS' | 'EVENEMENT' | 'ELECTION';

export type ProfileBadge = {
  id: string;
  code: string;
  title: string;
  description: string;
  category: ProfileBadgeCategory;
  earnedAt: string;
};

export type ProfileLearningData = {
  bulletins: Array<{
    id: string;
    period: string;
    average: number;
    createdAt: string;
    subjects: Array<{ name: string; score: number }>;
  }>;
  badges: ProfileBadge[];
};

export type BulletinAuditEntry = {
  id: string;
  bulletinId: string;
  etudiantNom: string;
  periode: string;
  superadminIdentifiant: string;
  accessedAt: string;
};
