import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CreateBeneficiarySchema, CreateAdminPublicationSchema } from '../../../../api_teachme/packages/shared/src';
import type { AccountStatus, AdminPublicationType, EventProposal } from '../../../../api_teachme/packages/shared/src';
import type { useAdminData } from '@/features/admin/useAdminData';
import { queryKeys } from '@/lib/queryKeys';

type AdminData = ReturnType<typeof useAdminData>;

export function useAdminActions(data: AdminData) {
  const { http, user, classes, refreshClasses, notify } = useApp();
  const queryClient = useQueryClient();
  const [newClassName, setNewClassName] = useState('');
  const [newClassLevel, setNewClassLevel] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryUsername, setBeneficiaryUsername] = useState('');
  const [beneficiaryEmail, setBeneficiaryEmail] = useState('');
  const [beneficiaryClassId, setBeneficiaryClassId] = useState('');
  const [beneficiaryConsent, setBeneficiaryConsent] = useState(false);
  const [publicationType, setPublicationType] = useState<AdminPublicationType>('ANNONCE');
  const [publicationClassId, setPublicationClassId] = useState('');
  const [publicationTitle, setPublicationTitle] = useState('');
  const [publicationContent, setPublicationContent] = useState('');
  const [publicationImageKey, setPublicationImageKey] = useState('');
  const [publicationVideoId, setPublicationVideoId] = useState('');
  const [quizOptions, setQuizOptions] = useState(['', '', '', '']);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [eventStartsAt, setEventStartsAt] = useState('');
  const [eventFormat, setEventFormat] = useState<'EN_LIGNE' | 'PRESENTIEL' | 'HYBRIDE'>('EN_LIGNE');
  const [eventLieu, setEventLieu] = useState('');
  const [publicationBusy, setPublicationBusy] = useState(false);
  const [publishingProposalId, setPublishingProposalId] = useState<string | null>(null);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  const handleStatusChange = async (userId: string, status: AccountStatus) => {
    try {
      await http.setUserStatus(userId, status);
      notify(`Statut mis à jour : ${status.replace('_', ' ')}`, 'success');
      await data.loadUsers();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Action refusée.', 'error');
    }
  };
  const handleCreateClass = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await http.createClass(newClassName, newClassLevel);
      setNewClassName('');
      setNewClassLevel('');
      await refreshClasses();
      notify('Nouvelle classe créée.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création impossible.', 'error');
    }
  };
  const handleCreateBeneficiary = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = CreateBeneficiarySchema.safeParse({
      nomComplet: beneficiaryName,
      identifiant: beneficiaryUsername,
      emailFoyer: beneficiaryEmail,
      classeId: beneficiaryClassId || classes[0]?.id || '',
      consentementMineur: beneficiaryConsent,
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.', 'error');
      return;
    }
    try {
      const result = await http.createBeneficiary(parsed.data);
      setBeneficiaryName('');
      setBeneficiaryUsername('');
      setBeneficiaryEmail('');
      setBeneficiaryConsent(false);
      await data.loadUsers();
      notify(result.message, 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création impossible.', 'error');
    }
  };
  const handleCreatePublication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const options = quizOptions.map((option, index) => ({ option: option.trim(), index })).filter((entry) => entry.option);
    const input = {
      type: publicationType,
      titre: publicationTitle,
      contenu: publicationContent,
      ...(publicationClassId ? { classeId: publicationClassId } : {}),
      ...(publicationImageKey ? { imageKey: publicationImageKey } : {}),
      ...(publicationVideoId.trim() ? { videoId: publicationVideoId.trim() } : {}),
      ...(publicationType === 'QUIZ' || publicationType === 'CONCOURS'
        ? { quizOptions: options.map((entry) => entry.option), quizCorrectIndex: options.findIndex((entry) => entry.index === quizCorrectIndex) }
        : {}),
      ...(publicationType === 'EVENEMENT'
        ? { ...(eventStartsAt ? { eventStartsAt: new Date(eventStartsAt).toISOString() } : {}), eventFormat, ...(eventLieu.trim() ? { eventLieu: eventLieu.trim() } : {}) }
        : {}),
    };
    const parsed = CreateAdminPublicationSchema.safeParse(input);
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Veuillez vérifier la publication.', 'error');
      return;
    }
    setPublicationBusy(true);
    try {
      await http.createAdminPublication(parsed.data);
      setPublicationTitle('');
      setPublicationContent('');
      setPublicationClassId('');
      setPublicationImageKey('');
      setPublicationVideoId('');
      setQuizOptions(['', '', '', '']);
      setQuizCorrectIndex(0);
      setEventStartsAt('');
      setEventLieu('');
      await data.loadPublications();
      notify('La publication est visible dans les actualités des élèves.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Publication impossible.', 'error');
    } finally {
      setPublicationBusy(false);
    }
  };
  const handlePublishProposal = async (proposal: EventProposal) => {
    setPublishingProposalId(proposal.id);
    try {
      await http.publishEventProposal(proposal.id);
      await Promise.all([data.loadEventProposals(), data.loadPublications()]);
      notify('L’événement a été publié dans les actualités des élèves.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Publication de l’événement impossible.', 'error');
    } finally {
      setPublishingProposalId(null);
    }
  };
  const handleLaunchDemoSession = async (sessionId: string) => {
    setDemoBusy(`session-${sessionId}`);
    try {
      await http.launchDemoSession(sessionId);
      await Promise.all([
        data.loadDemoOverview(),
        queryClient.invalidateQueries({
          queryKey: queryKeys.privateData(user?.id ?? '', 'sessions'),
        }),
      ]);
      notify('Tirage exécuté : la salle est immédiatement en direct.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible de lancer le tirage de démonstration.', 'error');
    } finally {
      setDemoBusy(null);
    }
  };
  const handleCloseDemoElection = async (electionId: string) => {
    setDemoBusy(`election-${electionId}`);
    try {
      const { election } = await http.closeDemoElection(electionId);
      await data.loadDemoOverview();
      notify(election.winnerName ? `Vote clôturé : ${election.winnerName} est élu(e).` : 'Vote clôturé à égalité.', election.winnerName ? 'success' : 'info');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible de clôturer le vote.', 'error');
    } finally {
      setDemoBusy(null);
    }
  };

  const pendingUsers = data.pendingUsers.filter((user) => user.hasGoogleLinked);
  const studentUsers = data.users.filter((user) => user.role !== 'SUPERADMIN');
  const matchingUsers = studentUsers;
  return {
    newClassName, setNewClassName, newClassLevel, setNewClassLevel,
    beneficiaryName, setBeneficiaryName, beneficiaryUsername, setBeneficiaryUsername,
    beneficiaryEmail, setBeneficiaryEmail, beneficiaryClassId, setBeneficiaryClassId,
    beneficiaryConsent, setBeneficiaryConsent, publicationType, setPublicationType,
    publicationClassId, setPublicationClassId,
    publicationTitle, setPublicationTitle, publicationContent, setPublicationContent,
    publicationImageKey, setPublicationImageKey, publicationVideoId, setPublicationVideoId,
    quizOptions, setQuizOptions, quizCorrectIndex, setQuizCorrectIndex,
    eventStartsAt, setEventStartsAt, eventFormat, setEventFormat, eventLieu, setEventLieu,
    publicationBusy, publishingProposalId, demoBusy, pendingUsers, studentUsers, matchingUsers,
    visibleUsers: matchingUsers, handleStatusChange,
    handleCreateClass, handleCreateBeneficiary, handleCreatePublication,
    handlePublishProposal, handleLaunchDemoSession, handleCloseDemoElection,
  };
}
