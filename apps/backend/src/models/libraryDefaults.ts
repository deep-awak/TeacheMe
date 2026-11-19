
import type { TeachMeDatabase } from '../types/database.js';

export function ensureDefaultLibraryFolders(db: TeachMeDatabase): void {
  db.libraryFolders ??= [];
  db.resources ??= [];
  const defaults = [
    { key: 'cours', nom: 'Cours' },
    { key: 'exercices', nom: 'Exercices' },
    { key: 'documents', nom: 'Documents' },
  ];

  for (const user of db.users) {
    for (const folder of defaults) {
      const alreadyExists = db.libraryFolders.some(
        (candidate) =>
          candidate.ownerId === user.id &&
          candidate.nom.trim().toLocaleLowerCase('fr') === folder.nom.toLocaleLowerCase('fr'),
      );
      if (!alreadyExists) {
        db.libraryFolders.push({
          id: `folder-default-${user.id}-${folder.key}`,
          ownerId: user.id,
          nom: folder.nom,
          isDefault: true,
          createdAt: user.createdAt,
        });
      }
    }

    const documentsFolder = db.libraryFolders.find(
      (folder) =>
        folder.ownerId === user.id &&
        folder.nom.trim().toLocaleLowerCase('fr') === 'documents',
    );
    if (documentsFolder) {
      for (const resource of db.resources) {
        if (resource.ownerId === user.id && !resource.folderId) {
          resource.folderId = documentsFolder.id;
        }
      }
    }
  }
}

