import { z } from 'zod';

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
  classeId: z.string().min(1).optional(),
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

