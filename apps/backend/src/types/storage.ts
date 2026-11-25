import type { DefaultDriveFolderKey, ResourceType } from '@teachme/shared';

export type FileStorage = {
  put: (buffer: Buffer, extension: string) => Promise<string>;
  getBuffer: (storageKey: string) => Promise<Buffer>;
  delete: (storageKey: string) => Promise<void>;
  exists: (storageKey: string) => Promise<boolean>;
};

export type GoogleDriveConfig = {
  clientEmail: string;
  privateKey: string;
  rootParentId: string;
};

export type DriveProvisionedWorkspace = {
  rootFolderId: string;
  subfolders: Record<DefaultDriveFolderKey, string>;
};

export type DriveFileUploadResult = {
  driveFileId: string;
  storageKey: string;
  sizeBytes: number;
};

export type DriveDownloadedStream = {
  stream: NodeJS.ReadableStream;
  sizeBytes?: number;
};

export type DriveWorkspaceStorage = {
  readonly isGoogleDrive: boolean;
  ensureUserWorkspace: (
    userId: string,
    existingRootDriveId?: string | null,
    existingSubfolderDriveIds?: Partial<Record<DefaultDriveFolderKey, string>>,
  ) => Promise<DriveProvisionedWorkspace>;
  createFolder: (name: string, parentDriveFolderId: string) => Promise<string>;
  findOrCreateFolder: (name: string, parentDriveFolderId: string) => Promise<string>;
  renameItem: (
    driveItemId: string,
    newName: string,
    userRootDriveFolderId: string,
  ) => Promise<void>;
  moveItem: (
    driveItemId: string,
    targetParentDriveFolderId: string,
    previousParentDriveFolderId: string | null,
    userRootDriveFolderId: string,
  ) => Promise<void>;
  deleteItem: (driveItemId: string, userRootDriveFolderId: string) => Promise<void>;
  uploadFileStream: (params: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    parentDriveFolderId: string;
    extension: string;
  }) => Promise<DriveFileUploadResult>;
  getFileStream: (params: {
    driveFileId?: string | null;
    storageKey?: string | null;
  }) => Promise<DriveDownloadedStream>;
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
  resourceType: ResourceType;
};
