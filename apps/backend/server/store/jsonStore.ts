export * from './models.js';
export { ensureDefaultSchoolClasses } from './schoolDefaults.js';
export { CLASS_GROUP_CAPACITY, DELEGATE_ELECTION_DURATION_MS, startDelegateElection, assignStudentToClassGroup, ensureClassGroups } from './classGroups.js';
export { ensureDefaultLibraryFolders } from './libraryDefaults.js';

import type { TeachMeDatabase } from './models.js';
import { ensureDefaultSchoolClasses } from './schoolDefaults.js';
import { ensureDefaultLibraryFolders } from './libraryDefaults.js';

export function createEmptyTeachMeDatabase(): TeachMeDatabase {
  const database: TeachMeDatabase = {
    users: [], classes: [], courses: [], resources: [], libraryFolders: [], sessions: [],
    feedbacks: [], bulletins: [], bulletinAudits: [], eventProposals: [], classGroups: [],
    communityPosts: [], globalPublications: [], delegateElections: [], profileBadges: [], assessments: [],
  };
  ensureDefaultSchoolClasses(database);
  ensureDefaultLibraryFolders(database);
  return database;
}
