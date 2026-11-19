import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { AdminClassesPanel } from '@/features/admin/AdminClassesPanel';
import { AdminAssessmentsPanel } from '@/features/admin/AdminAssessmentsPanel';
import { AdminDemoPanel } from '@/features/admin/AdminDemoPanel';
import { AdminProposalPanel } from '@/features/admin/AdminProposalPanel';
import { AdminPublicationPanel } from '@/features/admin/AdminPublicationPanel';
import { AdminUsersPanel } from '@/features/admin/AdminUsersPanel';
import { BeneficiaryForm } from '@/features/admin/BeneficiaryForm';
import { useAdminActions } from '@/features/admin/useAdminActions';
import { useAdminData } from '@/features/admin/useAdminData';

export function AdminView() {
  const { classes } = useApp();
  const [userSearch, setUserSearch] = useState('');
  const data = useAdminData(userSearch);
  const actions = useAdminActions(data);
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">Administration ONG</h2>
        <p className="text-sm text-[#525C6E]">Création des comptes bénéficiaires, suivi des comptes et gestion des classes.</p>
      </div>
      {data.demoOverview?.enabled && (
        <AdminDemoPanel
          overview={data.demoOverview}
          busy={actions.demoBusy}
          onLaunchSession={(id) => void actions.handleLaunchDemoSession(id)}
          onCloseElection={(id) => void actions.handleCloseDemoElection(id)}
        />
      )}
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
      <AdminAssessmentsPanel classes={classes} />
      <AdminProposalPanel
        proposals={data.eventProposals}
        loading={data.eventProposalsLoading}
        publishingId={actions.publishingProposalId}
        onPublish={(proposal) => void actions.handlePublishProposal(proposal)}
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
    </div>
  );
}
