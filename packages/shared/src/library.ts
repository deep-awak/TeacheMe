import { z } from 'zod';
import {
  ResourceVisibilitySchema,
  type CursorPage,
  type CursorPageRequest,
  type ResourceType,
  type ResourceVisibility,
} from './common.js';

export const DefaultDriveFolderKeySchema = z.enum(['lessons', 'exercices', 'livres', 'audio']);
export type DefaultDriveFolderKey = z.infer<typeof DefaultDriveFolderKeySchema>;

export const ShareResourceSchema = z.object({
  destinataireIdentifiant: z.string().trim().min(2, 'Identifiant du destinataire requis').optional(),
  destinataireIdentifiants: z.array(z.string().trim().min(2)).max(50).optional(),
}).refine(
  (value) => Boolean(value.destinataireIdentifiant) || Boolean(value.destinataireIdentifiants?.length),
  { message: 'Identifiant du destinataire requis' },
);

export const CreateLibraryFolderSchema = z.object({
  nom: z.string().trim().min(1, 'Le nom du dossier est requis.').max(60, 'Nom de dossier trop long.'),
  parentId: z.string().trim().min(1).nullable().optional(),
});
export type CreateLibraryFolderInput = z.infer<typeof CreateLibraryFolderSchema>;

export const UpdateLibraryFolderSchema = z.object({
  nom: z.string().trim().min(1, 'Le nom du dossier est requis.').max(60, 'Nom de dossier trop long.').optional(),
  parentId: z.string().trim().min(1).nullable().optional(),
}).refine(
  (value) => value.nom !== undefined || value.parentId !== undefined,
  { message: 'Aucune modification fournie pour le dossier.' },
);
export type UpdateLibraryFolderInput = z.infer<typeof UpdateLibraryFolderSchema>;

export const MoveLibraryResourceSchema = z.object({
  folderId: z.string().min(1).nullable(),
});

export const UpdateLibraryResourceSchema = z.object({
  titre: z.string().trim().min(2, 'Titre requis').max(120).optional(),
  fileName: z.string().trim().min(1, 'Nom de fichier requis').max(160).optional(),
  folderId: z.string().min(1).nullable().optional(),
}).refine(
  (value) => value.titre !== undefined || value.fileName !== undefined || value.folderId !== undefined,
  { message: 'Aucune modification fournie pour la ressource.' },
);
export type UpdateLibraryResourceInput = z.infer<typeof UpdateLibraryResourceSchema>;

export const UpdateResourceVisibilitySchema = z.object({
  visibility: ResourceVisibilitySchema,
  sharedWithIds: z.array(z.string().trim().min(1)).max(100).optional(),
  sharedWithIdentifiants: z.array(z.string().trim().min(2)).max(100).optional(),
});
export type UpdateResourceVisibilityInput = z.infer<typeof UpdateResourceVisibilitySchema>;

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
  visibility: ResourceVisibility;
  sharedWithIds: string[];
  sharedWithIdentifiants: string[];
  folderId: string | null;
  driveFileId: string | null;
  courseId: string | null;
  createdAt: string;
  updatedAt?: string;
};

export type LibraryFolder = {
  id: string;
  ownerId: string;
  parentId: string | null;
  driveFolderId: string | null;
  nom: string;
  isRoot: boolean;
  isDefault: boolean;
  defaultKey?: DefaultDriveFolderKey | null;
  createdAt: string;
  updatedAt?: string;
};

export type LibraryRecipientOption = {
  id: string;
  identifiant: string;
  nomComplet: string;
  classeNom: string | null;
  avatarId: number;
};

export type LibraryListQuery = CursorPageRequest & {
  scope?: 'owned' | 'shared' | 'public';
  folderId?: string;
  search?: string;
};

export type LibraryResourcesResult = {
  rootFolderId: string | null;
  folders: LibraryFolder[];
  folderCounts: Record<string, number>;
  counts: { owned: number; sharedWithMe: number; publicPlatform: number };
  resources: CursorPage<LibraryResource>;
};
