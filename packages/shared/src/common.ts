import { z } from 'zod';

export const UserRoleSchema = z.enum(['SUPERADMIN', 'ETUDIANT_BENEFICIAIRE', 'ETUDIANT_EXTERNE']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AccountStatusSchema = z.enum(['EN_ATTENTE', 'VALIDE', 'SUSPENDU']);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const ResourceTypeSchema = z.enum(['PDF', 'OFFICE', 'VIDEO', 'AUDIO', 'NOTE']);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

export const ResourceVisibilitySchema = z.enum(['PRIVATE', 'SHARED_WITH_USERS', 'PUBLIC_PLATFORM']);
export type ResourceVisibility = z.infer<typeof ResourceVisibilitySchema>;

export const SessionStatusSchema = z.enum(['OUVERTE', 'TIRAGE_EFFECTUE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export type CursorPageRequest = {
  cursor?: string;
  limit?: number;
};

export type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
};
