import { z } from 'zod';

export const UserRoleSchema = z.enum(['SUPERADMIN', 'ETUDIANT_BENEFICIAIRE', 'ETUDIANT_EXTERNE']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AccountStatusSchema = z.enum(['EN_ATTENTE', 'VALIDE', 'SUSPENDU']);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const ResourceTypeSchema = z.enum(['PDF', 'OFFICE', 'VIDEO', 'NOTE']);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

export const SessionStatusSchema = z.enum(['OUVERTE', 'TIRAGE_EFFECTUE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const RegisterSchema = z.object({
  identifiant: z
    .string()
    .trim()
    .min(3, 'L’identifiant doit contenir au moins 3 caractères')
    .max(40, 'Identifiant trop long')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Lettres, chiffres, points, tirets uniquement'),
  emailFoyer: z.string().trim().email('Adresse email invalide'),
  nomComplet: z.string().trim().min(2, 'Nom complet requis').max(80),
  password: z.string().min(6, 'Au moins 6 caractères'),
  role: z.enum(['ETUDIANT_BENEFICIAIRE', 'ETUDIANT_EXTERNE']),
  classeId: z.string().min(1, 'Veuillez choisir une classe'),
  consentementMineur: z.boolean().refine((v) => v === true, {
    message: 'Le consentement parental ou personnel est requis',
  }),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  identifiant: z.string().trim().min(1, 'Identifiant requis'),
  password: z.string().min(1, 'Mot de passe requis'),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const UpdateProfileSchema = z.object({
  nomComplet: z.string().trim().min(2).max(80),
  classeId: z.string().min(1),
  bio: z.string().trim().max(280).optional(),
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
});

export const ShareResourceSchema = z.object({
  destinataireIdentifiant: z.string().trim().min(2, 'Identifiant du destinataire requis'),
});

export const CreateSessionSchema = z.object({
  matiere: z.string().trim().min(2, 'Matière requise').max(60),
  theme: z.string().trim().min(4, 'Thème requis').max(140),
  classeId: z.string().min(1, 'Classe requise'),
  dateHeure: z.string().min(1, 'Date et heure requises'),
  dureeMinutes: z.coerce.number().int().min(15).max(180).default(60),
  nbPlaces: z.coerce.number().int().min(5, 'Minimum 5 places').max(10, 'Maximum 10 places').default(5),
});
export type CreateSessionInput = z.infer<typeof CreateSessionSchema>;

export const CreateFeedbackSchema = z.object({
  note: z.coerce.number().int().min(1).max(5),
  commentaire: z.string().trim().min(5, 'Merci d’écrire un bref retour (min. 5 caractères)').max(500),
});
export type CreateFeedbackInput = z.infer<typeof CreateFeedbackSchema>;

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
  createdAt: string;
};

export type SchoolClass = {
  id: string;
  nom: string;
  niveau: string;
  createdAt: string;
};

export type Course = {
  id: string;
  titre: string;
  matiere: string;
  classeId: string;
  classeNom?: string;
  description: string;
  auteurNom: string;
  createdAt: string;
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
  courseId: string | null;
  createdAt: string;
};

export type StudySession = {
  id: string;
  animateurId: string;
  animateurNom: string;
  animateurIdentifiant: string;
  classeId: string;
  classeNom: string;
  matiere: string;
  theme: string;
  dateHeure: string;
  dureeMinutes: number;
  nbPlaces: number;
  statut: SessionStatus;
  inscritsIds: string[];
  selectionnesIds: string[];
  inscritsDetails?: Array<{ id: string; nomComplet: string; identifiant: string; selectionne: boolean }>;
  feedbackCount?: number;
  averageRating?: number | null;
  createdAt: string;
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

export type BulletinAuditEntry = {
  id: string;
  bulletinId: string;
  etudiantNom: string;
  periode: string;
  superadminIdentifiant: string;
  accessedAt: string;
};
