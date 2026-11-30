import { z } from 'zod';
import type { SessionStatus } from './common.js';
import type { CursorPageRequest } from './common.js';
import type { DelegateElectionStatus } from './community-types.js';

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
  dateFin: SessionDateTimeSchema,
  dureeMinutes: z.coerce.number().int().min(30).max(180).optional(),
  nbPlaces: z.coerce.number().int().min(5, 'Minimum 5 places').max(10, 'Maximum 10 places').default(5),
}).refine((value) => Boolean(value.classeIds?.length || value.classeId), {
  path: ['classeIds'],
  message: 'Veuillez choisir au moins une classe cible.',
}).transform((value) => {
  const start = Date.parse(value.dateHeure);
  const end = Date.parse(value.dateFin);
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
  if (!Number.isInteger(durationMinutes) || durationMinutes < 30 || durationMinutes > 180 || durationMinutes % 30 !== 0) {
    context.addIssue({
      code: 'custom',
      path: ['dateFin'],
      message: 'La durée doit être un multiple de 30 minutes, entre 30 et 180 minutes.',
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

export const UpdateSessionSchema = CreateSessionSchema;
export type UpdateSessionInput = z.infer<typeof UpdateSessionSchema>;

export const CreateFeedbackSchema = z.object({
  note: z.coerce.number().int().min(1).max(5),
  commentaire: z.string().trim().min(5, 'Merci d’écrire un bref retour (min. 5 caractères)').max(500),
});
export type CreateFeedbackInput = z.infer<typeof CreateFeedbackSchema>;

export const InviteSessionSchema = z.object({
  userIds: z.array(z.string().min(1)).max(200).optional(),
  inviteAllClass: z.boolean().optional().default(false),
}).refine((value) => Boolean(value.inviteAllClass) || Boolean(value.userIds?.length), {
  message: 'Sélectionnez une personne ou toute une classe.',
});
export type InviteSessionInput = z.infer<typeof InviteSessionSchema>;

export const RespondSessionInvitationSchema = z.object({
  response: z.enum(['ACCEPTEE', 'REFUSEE']),
});
export type RespondSessionInvitationInput = z.infer<typeof RespondSessionInvitationSchema>;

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
  invitedIds: string[];
  acceptedInviteIds: string[];
  declinedInviteIds: string[];
  invitationStatus?: 'ACCEPTEE' | 'REFUSEE' | null;
  inscritsDetails?: Array<{ id: string; nomComplet: string; identifiant: string; selectionne: boolean }>;
  feedbackCount?: number;
  averageRating?: number | null;
  createdAt: string;
  meetUrl?: string | null;
};

export type SessionListQuery = CursorPageRequest & {
  statut?: 'OUVERTE' | 'LIVE' | 'TERMINEE';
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

