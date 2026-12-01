import { z } from 'zod';
import type { AccountStatus, UserRole } from './common.js';
import type { CursorPageRequest } from './common.js';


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
  identifiant: z.string().trim().min(1, 'Adresse email ou identifiant requis').max(254),
  password: z.string().min(1, 'Mot de passe requis').max(128),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const GooglePasswordSetupSchema = z.object({
  setupToken: z.string().min(1, 'Session Google expirée. Reconnectez-vous avec Google.'),
  password: z.string().min(12, 'Le mot de passe doit contenir au moins 12 caractères').max(128),
  confirmationMotDePasse: z.string().min(1, 'Veuillez confirmer le mot de passe'),
  classeId: z.string().min(1, 'Veuillez choisir une classe').optional(),
  nomComplet: z.string().trim().min(2, 'Nom complet requis').max(80).optional(),
  consentementMineur: z.boolean().optional(),
}).refine((value) => value.password === value.confirmationMotDePasse, {
  path: ['confirmationMotDePasse'],
  message: 'Les deux mots de passe ne correspondent pas.',
});
export type GooglePasswordSetupInput = z.infer<typeof GooglePasswordSetupSchema>;

export const VerifyEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email('Adresse email invalide').max(254),
  code: z.string().length(6, 'Le code doit contenir 6 chiffres').regex(/^\d{6}$/, 'Le code doit contenir 6 chiffres'),
  password: z.string().min(12, 'Le mot de passe doit contenir au moins 12 caractères').max(128).optional(),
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
  pendingPasswordValidation?: boolean;
  hasGoogleLinked?: boolean;
};

export type AdminUserListQuery = CursorPageRequest & {
  search?: string;
  statut?: AccountStatus;
};

export type SchoolClass = {
  id: string;
  nom: string;
  niveau: string;
  createdAt: string;
};
