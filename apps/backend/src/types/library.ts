import type { LibraryFolder, LibraryResource } from '@teachme/shared';

export type LibraryResourceUploadInput = {
  titre: string;
  matiere: string;
  courseId: string | null;
  folderId: string | null;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
};

export type LibraryResourcesResult = {
  folders: LibraryFolder[];
  owned: LibraryResource[];
  sharedWithMe: LibraryResource[];
};

export type DownloadedLibraryFile = {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
};
