import type { DefaultDriveFolderKey } from '@teachme/shared';
import type { TeachMeDatabase } from '@/types/database.js';

const DEFAULT_SUBFOLDERS: ReadonlyArray<{ key: DefaultDriveFolderKey; nom: string }> = [
  { key: 'lessons', nom: 'lessons' },
  { key: 'exercices', nom: 'exercices' },
  { key: 'livres', nom: 'livres' },
  { key: 'audio', nom: 'audio' },
];

export function ensureDefaultLibraryFolders(db: TeachMeDatabase): void {
  db.libraryFolders ??= [];
  db.resources ??= [];

  for (const user of db.users) {
    let rootFolder = db.libraryFolders.find(
      (folder) => folder.ownerId === user.id && folder.isRoot,
    );
    if (!rootFolder) {
      rootFolder = {
        id: `folder-root-${user.id}`,
        ownerId: user.id,
        parentId: null,
        driveFolderId: user.driveRootFolderId ?? null,
        nom: `user_${user.id}`,
        isRoot: true,
        isDefault: true,
        defaultKey: null,
        createdAt: user.createdAt,
      };
      db.libraryFolders.unshift(rootFolder);
    } else {
      rootFolder.parentId = null;
      if (user.driveRootFolderId && !rootFolder.driveFolderId) {
        rootFolder.driveFolderId = user.driveRootFolderId;
      }
      if (rootFolder.driveFolderId && !user.driveRootFolderId) {
        user.driveRootFolderId = rootFolder.driveFolderId;
      }
    }

    // Upgrade legacy default folders (Cours / Exercices / Documents) on first migration
    if (!user.driveDefaultFoldersInitialized) {
      const legacyMappings: Array<{ legacyId: string; key: DefaultDriveFolderKey; nom: string }> = [
        { legacyId: `folder-default-${user.id}-cours`, key: 'lessons', nom: 'lessons' },
        { legacyId: `folder-default-${user.id}-exercices`, key: 'exercices', nom: 'exercices' },
        { legacyId: `folder-default-${user.id}-documents`, key: 'livres', nom: 'livres' },
      ];

      for (const mapping of legacyMappings) {
        const legacyFolder = db.libraryFolders.find(
          (folder) => folder.ownerId === user.id && folder.id === mapping.legacyId,
        );
        if (legacyFolder && !legacyFolder.defaultKey) {
          legacyFolder.defaultKey = mapping.key;
          legacyFolder.nom = mapping.nom;
          legacyFolder.parentId = rootFolder.id;
          legacyFolder.isRoot = false;
          legacyFolder.isDefault = true;
        }
      }

      for (const def of DEFAULT_SUBFOLDERS) {
        const exists = db.libraryFolders.some(
          (folder) =>
            folder.ownerId === user.id &&
            !folder.isRoot &&
            (folder.defaultKey === def.key ||
              folder.nom.trim().toLocaleLowerCase('fr') === def.nom.toLocaleLowerCase('fr')),
        );
        if (!exists) {
          db.libraryFolders.push({
            id: `folder-default-${user.id}-${def.key}`,
            ownerId: user.id,
            parentId: rootFolder.id,
            driveFolderId: null,
            nom: def.nom,
            isRoot: false,
            isDefault: true,
            defaultKey: def.key,
            createdAt: user.createdAt,
          });
        }
      }

      user.driveDefaultFoldersInitialized = true;
    }

    // Attach any parentless non-root folders under the user's root folder
    for (const folder of db.libraryFolders) {
      if (folder.ownerId === user.id && !folder.isRoot && !folder.parentId) {
        folder.parentId = rootFolder.id;
      }
    }

    // Place orphan resources into livres/ (or root)
    const fallbackFolder =
      db.libraryFolders.find(
        (folder) => folder.ownerId === user.id && folder.defaultKey === 'livres',
      ) ??
      db.libraryFolders.find(
        (folder) => folder.ownerId === user.id && !folder.isRoot,
      ) ??
      rootFolder;

    for (const resource of db.resources) {
      if (resource.ownerId === user.id && !resource.folderId) {
        resource.folderId = fallbackFolder.id;
      }
    }
  }
}
