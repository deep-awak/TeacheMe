import type { LibraryResourcesResult, ResourceVisibility } from '@teachme/shared';

export type LibraryResourceUploadInput = {
  titre: string;
  matiere: string;
  courseId: string | null;
  folderId: string | null;
  visibility?: ResourceVisibility;
  sharedWithIdentifiants?: string[];
  originalName: string;
  mimeType: string;
  buffer: Buffer;
};

export type { LibraryResourcesResult } from '@teachme/shared';

export type DownloadedLibraryFile = {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
};

export type StreamedLibraryFile = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  stream: NodeJS.ReadableStream;
};
