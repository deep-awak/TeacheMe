import { z } from 'zod';
import type { CursorPage, CursorPageRequest, ResourceType } from './common.js';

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

export type LibraryListQuery = CursorPageRequest & {
  scope?: 'owned' | 'shared';
  folderId?: string;
};

export type LibraryResourcesResult = {
  folders: LibraryFolder[];
  folderCounts: Record<string, number>;
  counts: { owned: number; sharedWithMe: number };
  resources: CursorPage<LibraryResource>;
};

