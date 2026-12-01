import type { TeachMeServiceDeps, TeachMeService } from '@/types/services.js';
import { createTeachMeServiceRuntime } from '@/services/teachmeService.runtime.js';
import { AccountRegistrationService } from '@/modules/auth/service/teachmeService.registration.js';
import { BeneficiaryAccountService } from '@/modules/auth/service/teachmeService.beneficiaryAccounts.js';
import { AccountAccessService } from '@/modules/auth/service/teachmeService.accountAccess.js';
import { ProfileLearningService } from '@/modules/profile/service/teachmeService.profileLearning.js';
import { DashboardLeaderboardService } from '@/modules/profile/service/teachmeService.dashboardLeaderboard.js';
import { ClassCommunityService } from '@/modules/community/service/teachmeService.classCommunity.js';
import { CommunityPostService } from '@/modules/community/service/teachmeService.communityPosts.js';
import { PublicationInteractionService } from '@/modules/community/service/teachmeService.publicationInteractions.js';
import { DelegateElectionService } from '@/modules/community/service/teachmeService.delegateElections.js';
import { AdminContentService } from '@/modules/admin/service/teachmeService.adminContent.js';
import { AdminAccountService } from '@/modules/admin/service/teachmeService.adminAccounts.js';
import { CourseService } from '@/modules/courses/service/teachmeService.courses.js';
import { LibraryCatalogService } from '@/modules/library/service/teachmeService.libraryCatalog.js';
import { LibraryResourceService } from '@/modules/library/service/teachmeService.libraryResources.js';
import { LibraryFileService } from '@/modules/library/service/teachmeService.libraryFiles.js';
import { SessionRegistrationService } from '@/modules/sessions/service/teachmeService.sessionRegistration.js';
import { SessionLifecycleService } from '@/modules/sessions/service/teachmeService.sessionLifecycle.js';
import { DemoControlService } from '@/modules/sessions/service/teachmeService.demoControls.js';
import { SessionFeedbackService } from '@/modules/sessions/service/teachmeService.sessionFeedback.js';
import { BulletinService } from '@/modules/bulletins/service/teachmeService.bulletins.js';
import { BulletinAuditService } from '@/modules/bulletins/service/teachmeService.bulletinAudit.js';
import { AssessmentService } from '@/modules/assessments/service/teachmeService.assessments.js';
import { OfficialProgramService } from '@/modules/programs/officialProgramService.js';
import { createOfficialProgramStorage } from '@/modules/programs/officalProgramStorage.js';

export function createTeachMeService(deps: TeachMeServiceDeps) {
  const runtime = createTeachMeServiceRuntime(deps);
  return {
    ...new AccountRegistrationService(runtime).operations(),
    ...new BeneficiaryAccountService(runtime).operations(),
    ...new AccountAccessService(runtime).operations(),
    ...new ProfileLearningService(runtime).operations(),
    ...new DashboardLeaderboardService(runtime).operations(),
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
    ...new OfficialProgramService(
      runtime,
      createOfficialProgramStorage(
        deps.officialStorageRoot ?? './data/uploads',
        deps.driveStorage,
        deps.officialDriveRootParentId,
        deps.publicMediaStorage,
      ),
    ).operations(),
  };
}

