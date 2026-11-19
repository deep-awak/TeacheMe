import type { TeachMeDatabase, StoredUser } from '../types/database.js';

export function createAdminOnlyDatabase(
  database: TeachMeDatabase,
  identifiant: string,
): TeachMeDatabase {
  const admins = database.users.filter(
    (user) => user.identifiant === identifiant && user.role === 'SUPERADMIN',
  );
  const superadmins = database.users.filter((user) => user.role === 'SUPERADMIN');
  if (admins.length !== 1 || superadmins.length !== 1) {
    throw new Error('Un seul superadmin correspondant doit exister pour nettoyer les données.');
  }

  const admin: StoredUser = admins[0]!;
  return {
    ...database,
    users: [admin],
    courses: [],
    resources: [],
    libraryFolders: [],
    sessions: [],
    feedbacks: [],
    bulletins: [],
    bulletinAudits: [],
    eventProposals: [],
    classGroups: [],
    communityPosts: [],
    globalPublications: [],
    delegateElections: [],
    profileBadges: [],
  };
}
