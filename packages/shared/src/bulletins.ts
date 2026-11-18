import { z } from 'zod';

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
