import { useState, type Dispatch, type SetStateAction } from 'react';
import type { AppContextValue } from '../../context/appContextTypes';
import { HttpApiError } from '../../lib/httpClient';
import type { ClassCommunity, CommunityElection } from '@teachme/shared';

type Props = {
  http: AppContextValue['http'];
  notify: AppContextValue['notify'];
  community: ClassCommunity | null;
  postContent: string;
  setPostContent: Dispatch<SetStateAction<string>>;
  refresh: () => Promise<void>;
};

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof HttpApiError || error instanceof Error ? error.message : fallback;

export function useCommunityActions({ http, notify, community, postContent, setPostContent, refresh }: Props) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedCandidates, setSelectedCandidates] = useState<Record<string, string>>({});
  const currentGroup = community?.groups.find((group) => group.id === community.currentGroupId);

  const handlePost = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentGroup || !postContent.trim()) return;
    setBusyAction('post');
    try {
      await http.createCommunityPost(currentGroup.id, { content: postContent });
      setPostContent('');
      await refresh();
      notify('Votre actualité a été publiée dans la classe.', 'success');
    } catch (error) {
      notify(errorMessage(error, 'Publication impossible.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLike = async (postId: string) => {
    setBusyAction(`like-${postId}`);
    try {
      await http.toggleCommunityPostLike(postId);
      await refresh();
    } catch (error) {
      notify(errorMessage(error, 'Impossible de modifier la réaction.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleComment = async (postId: string, content: string): Promise<boolean> => {
    setBusyAction(`comment-${postId}`);
    try {
      await http.createCommunityComment(postId, { content });
      await refresh();
      return true;
    } catch (error) {
      notify(errorMessage(error, 'Impossible de publier le commentaire.'), 'error');
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleAnswer = async (publicationId: string, optionIndex: number): Promise<boolean> => {
    setBusyAction(`answer-${publicationId}`);
    try {
      await http.answerGlobalQuiz(publicationId, optionIndex);
      await refresh();
      notify('Votre réponse a été enregistrée.', 'success');
      return true;
    } catch (error) {
      notify(errorMessage(error, 'Impossible d’enregistrer votre réponse.'), 'error');
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleParticipate = async (publicationId: string): Promise<boolean> => {
    setBusyAction(`participate-${publicationId}`);
    try {
      await http.participateInEvent(publicationId);
      await refresh();
      notify('Inscription enregistrée. Un badge apparaîtra dans votre profil.', 'success');
      return true;
    } catch (error) {
      notify(errorMessage(error, 'Impossible de rejoindre cet événement.'), 'error');
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleVote = async (election: CommunityElection) => {
    const candidateId = selectedCandidates[election.id] ?? election.candidates[0]?.id;
    if (!candidateId) return;
    if (!window.confirm('Confirmer votre vote secret ? Vous ne pourrez pas voter une deuxième fois.')) return;
    setBusyAction(`vote-${election.id}`);
    try {
      const result = await http.castDelegateVote(election.id, candidateId);
      notify(
        result.accepted ? 'Votre bulletin secret a été enregistré.' : result.status === 'EGALITE' ? 'Le vote est terminé à égalité.' : 'Le vote est maintenant clôturé.',
        result.accepted ? 'success' : 'info',
      );
      await refresh();
    } catch (error) {
      notify(errorMessage(error, 'Impossible de déposer votre bulletin.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return {
    busyAction,
    selectedCandidates,
    setSelectedCandidates,
    currentGroup,
    handlePost,
    handleLike,
    handleComment,
    handleAnswer,
    handleParticipate,
    handleVote,
  };
}
