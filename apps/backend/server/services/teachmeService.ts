import type { TeachMeServiceDeps } from './teachMeService.types.js';
import { createTeachMeServiceRuntime } from './teachmeService.runtime.js';
import { AccountRegistrationService } from './teachmeService.registration.js';
import { BeneficiaryAccountService } from './teachmeService.beneficiaryAccounts.js';
import { AccountAccessService } from './teachmeService.accountAccess.js';
import { ProfileLearningService } from './teachmeService.profileLearning.js';
import { ClassCommunityService } from './teachmeService.classCommunity.js';
import { CommunityPostService } from './teachmeService.communityPosts.js';
import { PublicationInteractionService } from './teachmeService.publicationInteractions.js';
import { DelegateElectionService } from './teachmeService.delegateElections.js';
import { AdminContentService } from './teachmeService.adminContent.js';
import { AdminAccountService } from './teachmeService.adminAccounts.js';
import { CourseService } from './teachmeService.courses.js';
import { LibraryCatalogService } from './teachmeService.libraryCatalog.js';
import { LibraryResourceService } from './teachmeService.libraryResources.js';
import { LibraryFileService } from './teachmeService.libraryFiles.js';
import { SessionRegistrationService } from './teachmeService.sessionRegistration.js';
import { SessionLifecycleService } from './teachmeService.sessionLifecycle.js';
import { DemoControlService } from './teachmeService.demoControls.js';
import { SessionFeedbackService } from './teachmeService.sessionFeedback.js';
import { BulletinService } from './teachmeService.bulletins.js';
import { BulletinAuditService } from './teachmeService.bulletinAudit.js';
import { AssessmentService } from './teachmeService.assessments.js';

export function createTeachMeService(deps: TeachMeServiceDeps) {
  const runtime = createTeachMeServiceRuntime(deps);
  return {
    ...new AccountRegistrationService(runtime).operations(),
    ...new BeneficiaryAccountService(runtime).operations(),
    ...new AccountAccessService(runtime).operations(),
    ...new ProfileLearningService(runtime).operations(),
    ...new ClassCommunityService(runtime).operations(),
    ...new CommunityPostService(runtime).operations(),
    ...new PublicationInteractionService(runtime).operations(),
    ...new DelegateElectionService(runtime).operations(),
    ...new AdminContentService(runtime).operations(),
    ...new AdminAccountService(runtime).operations(),
    ...new CourseService(runtime).operations(),
    ...new LibraryCatalogService(runtime).operations(),
    ...new LibraryResourceService(runtime).operations(),
    ...new LibraryFileService(runtime).operations(),
    ...new SessionRegistrationService(runtime).operations(),
    ...new SessionLifecycleService(runtime).operations(),
    ...new DemoControlService(runtime).operations(),
    ...new SessionFeedbackService(runtime).operations(),
    ...new BulletinService(runtime).operations(),
    ...new BulletinAuditService(runtime).operations(),
    ...new AssessmentService(runtime).operations(),
  };
}

export type TeachMeService = ReturnType<typeof createTeachMeService>;
