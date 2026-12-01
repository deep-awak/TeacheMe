export { ensureDefaultSchoolClasses } from '@/models/schoolDefaults.js';
export { CLASS_GROUP_CAPACITY, DELEGATE_ELECTION_DURATION_MS, startDelegateElection, assignStudentToClassGroup, ensureClassGroups } from '@/models/classGroups.js';
export { ensureDefaultLibraryFolders } from '@/models/libraryDefaults.js';

import type { TeachMeDatabase } from '@/types/database.js';
import { ensureDefaultSchoolClasses } from '@/models/schoolDefaults.js';
import { ensureClassGroups } from '@/models/classGroups.js';
import { ensureDefaultLibraryFolders } from '@/models/libraryDefaults.js';

export function normalizeTeachMeDatabase(db: TeachMeDatabase): TeachMeDatabase {
  db.users ??= [];
  db.classes ??= [];
  db.courses ??= [];
  db.resources ??= [];
  db.libraryFolders ??= [];
  db.sessions ??= [];
  db.feedbacks ??= [];
  db.bulletins ??= [];
  db.bulletinAudits ??= [];
  db.eventProposals ??= [];
  db.classGroups ??= [];
  db.communityPosts ??= [];
  db.globalPublications ??= [];
  db.delegateElections ??= [];
  db.profileBadges ??= [];
  db.assessments ??= [];
  db.officialPrograms ??= [];
  db.officialProgramChunks ??= [];
  db.learningProgress ??= [];
  db.courseCompletions ??= [];
  ensureDefaultSchoolClasses(db);
  ensureClassGroups(db);
  for (const folder of db.libraryFolders) {
    folder.parentId ??= null;
    folder.driveFolderId ??= null;
    folder.isRoot ??= false;
    folder.defaultKey ??= null;
  }
  for (const resource of db.resources) {
    resource.folderId ??= null;
    resource.driveFileId ??= null;
    const rawVisibility = resource.visibility as string | undefined;
    if (rawVisibility === 'SHARED') {
      resource.visibility = 'SHARED_WITH_USERS';
    } else if (rawVisibility === 'PUBLISHED') {
      resource.visibility = 'PUBLIC_PLATFORM';
    } else if (
      rawVisibility !== 'PRIVATE' &&
      rawVisibility !== 'SHARED_WITH_USERS' &&
      rawVisibility !== 'PUBLIC_PLATFORM'
    ) {
      resource.visibility = resource.sharedWithIds.length > 0 ? 'SHARED_WITH_USERS' : 'PRIVATE';
    }
  }
  for (const publication of db.globalPublications) publication.eventParticipantIds ??= [];
  for (const session of db.sessions) {
    session.invitedIds ??= [];
    session.acceptedInviteIds ??= [];
    session.declinedInviteIds ??= [];
  }
  for (const program of db.officialPrograms) {
    program.publicationStatus ??= 'NON_ANALYSE';
    program.plan ??= null;
    program.publishedAt ??= null;
  }
  ensureDefaultLibraryFolders(db);
  for (const course of db.courses) {
    course.isPublic ??= false;
  }
  for (const user of db.users) {
    user.emailVerifiedAt ??= null;
    user.emailVerificationTokenHash ??= null;
    user.emailVerificationExpiresAt ??= null;
    user.requiresPasswordSetup ??= false;
    user.requiresEmailVerification ??= !user.emailVerifiedAt;
    user.googleSub ??= null;
    user.pendingPasswordValidation ??= false;
    user.driveRootFolderId ??= null;
    user.emailFoyer = user.emailFoyer.trim().toLowerCase();
  }
  return db;
}

export function createEmptyTeachMeDatabase(): TeachMeDatabase {
  const database: TeachMeDatabase = {
    users: [], classes: [], courses: [], resources: [], libraryFolders: [], sessions: [],
    feedbacks: [], bulletins: [], bulletinAudits: [], eventProposals: [], classGroups: [],
    communityPosts: [], globalPublications: [], delegateElections: [], profileBadges: [], assessments: [],
    officialPrograms: [], officialProgramChunks: [], learningProgress: [], courseCompletions: [],
  };
  return normalizeTeachMeDatabase(database);
}
