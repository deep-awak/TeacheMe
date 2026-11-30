import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { AdminClassesPanel } from '@/features/admin/AdminClassesPanel';
import { AdminAssessmentsPanel } from '@/features/admin/AdminAssessmentsPanel';
import { AdminAssignmentsPanel } from '@/features/admin/AdminAssignmentsPanel';
import { AdminDemoPanel } from '@/features/admin/AdminDemoPanel';
import { AdminProposalPanel } from '@/features/admin/AdminProposalPanel';
import { AdminPublicationPanel } from '@/features/admin/AdminPublicationPanel';
import { AdminUsersPanel } from '@/features/admin/AdminUsersPanel';
import { AdminOfficialProgramsPanel } from '@/features/admin/AdminOfficialProgramsPanel';
import { BeneficiaryForm } from '@/features/admin/BeneficiaryForm';
import { useAdminActions } from '@/features/admin/useAdminActions';
import { useAdminData } from '@/features/admin/useAdminData';
import { PageHeader, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';

export function AdminView() {
  const { classes } = useApp();
  const [userSearch, setUserSearch] = useState('');
  const [adminTab, setAdminTab] = useState<'users' | 'publications' | 'assessments' | 'assignments' | 'programs'>('programs');
  const data = useAdminData(userSearch);
  const actions = useAdminActions(data);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Administration ONG"
        description="Création des comptes bénéficiaires, suivi des comptes et gestion des classes."
      />

      {data.demoOverview?.enabled && (
        <AdminDemoPanel
          overview={data.demoOverview}
          busy={actions.demoBusy}
          onLaunchSession={(id) => void actions.handleLaunchDemoSession(id)}
          onCloseElection={(id) => void actions.handleCloseDemoElection(id)}
        />
      )}

      <Tabs
        value={adminTab}
        onValueChange={(value) => setAdminTab(value as typeof adminTab)}
        className="space-y-6"
      >
        <TabsList className="h-auto flex-wrap p-1">
          <TabsTrigger value="programs" className="px-4 py-1.5">
            Programmes officiels & Bibliothèque
          </TabsTrigger>
          <TabsTrigger value="users" className="px-4 py-1.5">
            Comptes & Classes
          </TabsTrigger>
          <TabsTrigger value="publications" className="px-4 py-1.5">
            Actualités & Événements
          </TabsTrigger>
          <TabsTrigger value="assessments" className="px-4 py-1.5">
            Examens QCM
          </TabsTrigger>
          <TabsTrigger value="assignments" className="px-4 py-1.5">
            Devoirs & Corrections
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <BeneficiaryForm
            classes={classes}
            name={actions.beneficiaryName}
            username={actions.beneficiaryUsername}
            email={actions.beneficiaryEmail}
            classId={actions.beneficiaryClassId}
            consent={actions.beneficiaryConsent}
            onNameChange={actions.setBeneficiaryName}
            onUsernameChange={actions.setBeneficiaryUsername}
            onEmailChange={actions.setBeneficiaryEmail}
            onClassIdChange={actions.setBeneficiaryClassId}
            onConsentChange={actions.setBeneficiaryConsent}
            onSubmit={(event) => void actions.handleCreateBeneficiary(event)}
          />
          <AdminUsersPanel
            pendingUsers={actions.pendingUsers}
            studentUsers={actions.studentUsers}
            visibleUsers={actions.visibleUsers}
            matchingUsersCount={data.usersCount}
            loading={data.loading}
            search={userSearch}
            hasMoreUsers={data.usersHasMore}
            hasMorePendingUsers={data.pendingUsersHasMore}
            onSearch={setUserSearch}
            onStatusChange={(id, status) => void actions.handleStatusChange(id, status)}
            onShowMore={() => void data.loadMoreUsers()}
            onShowMorePending={() => void data.loadMorePendingUsers()}
          />
          <AdminClassesPanel
            classes={classes}
            name={actions.newClassName}
            level={actions.newClassLevel}
            onNameChange={actions.setNewClassName}
            onLevelChange={actions.setNewClassLevel}
            onSubmit={(event) => void actions.handleCreateClass(event)}
          />
        </TabsContent>

        <TabsContent value="publications" className="space-y-6">
          <AdminPublicationPanel
            type={actions.publicationType}
            classeId={actions.publicationClassId}
            classes={classes}
            title={actions.publicationTitle}
            content={actions.publicationContent}
            imageKey={actions.publicationImageKey}
            videoId={actions.publicationVideoId}
            quizOptions={actions.quizOptions}
            correctIndex={actions.quizCorrectIndex}
            eventStartsAt={actions.eventStartsAt}
            eventFormat={actions.eventFormat}
            eventLieu={actions.eventLieu}
            busy={actions.publicationBusy}
            publications={data.publications}
            loading={data.publicationsLoading}
            onTypeChange={actions.setPublicationType}
            onClassChange={actions.setPublicationClassId}
            onTitleChange={actions.setPublicationTitle}
            onContentChange={actions.setPublicationContent}
            onImageChange={actions.setPublicationImageKey}
            onVideoChange={actions.setPublicationVideoId}
            onQuizOptionsChange={actions.setQuizOptions}
            onCorrectIndexChange={actions.setQuizCorrectIndex}
            onStartsAtChange={actions.setEventStartsAt}
            onFormatChange={actions.setEventFormat}
            onPlaceChange={actions.setEventLieu}
            onSubmit={(event) => void actions.handleCreatePublication(event)}
          />
          <AdminProposalPanel
            proposals={data.eventProposals}
            loading={data.eventProposalsLoading}
            publishingId={actions.publishingProposalId}
            onPublish={(proposal) => void actions.handlePublishProposal(proposal)}
          />
        </TabsContent>

        <TabsContent value="assessments" className="space-y-6">
          <AdminAssessmentsPanel classes={classes} />
        </TabsContent>
        <TabsContent value="assignments" className="space-y-6">
          <AdminAssignmentsPanel classes={classes} />
        </TabsContent>
        <TabsContent value="programs" className="space-y-6">
          <AdminOfficialProgramsPanel classes={classes} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
