export type FileStorage = {
  put: (buffer: Buffer, extension: string) => Promise<string>;
  getBuffer: (storageKey: string) => Promise<Buffer>;
  delete: (storageKey: string) => Promise<void>;
  exists: (storageKey: string) => Promise<boolean>;
};

export type GitHubMediaConfig = {
  owner: string;
  repo: string;
  branch: string;
  token: string;
};

export type PublicMediaFolder = 'images' | 'videos' | 'pdf';

export type PublicMediaStorage = {
  put: (
    buffer: Buffer,
    folder: PublicMediaFolder,
    extension: string,
  ) => Promise<{ path: string; url: string }>;
};

export type DetectedCourseMedia = {
  extension: string;
  mimeType: string;
  folder: PublicMediaFolder;
};

export type DetectedUpload = {
  valid: boolean;
  ext: string;
  normalizedMime: string;
  resourceType: 'PDF' | 'OFFICE' | 'VIDEO' | 'NOTE';
};
