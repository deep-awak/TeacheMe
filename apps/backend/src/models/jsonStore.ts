export { ensureDefaultSchoolClasses } from '@/models/schoolDefaults.js';
export { CLASS_GROUP_CAPACITY, DELEGATE_ELECTION_DURATION_MS, startDelegateElection, assignStudentToClassGroup, ensureClassGroups } from '@/models/classGroups.js';
export { ensureDefaultLibraryFolders } from '@/models/libraryDefaults.js';

import type { TeachMeDatabase } from '@/types/database.js';
import { ensureDefaultSchoolClasses } from '@/models/schoolDefaults.js';
import { ensureDefaultLibraryFolders } from '@/models/libraryDefaults.js';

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
