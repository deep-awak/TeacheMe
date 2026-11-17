import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Heart,
  LoaderCircle,
  MessageCircle,
  Megaphone,
  RefreshCw,
  Send,
  ShieldCheck,
  Trophy,
  UsersRound,
  Vote,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type {
  ClassCommunity,
  CommunityElection,
  CommunityPost,
  GlobalPublication,
} from '../../shared/schemas';

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof HttpApiError || error instanceof Error ? error.message : fallback;

function getTimeRemaining(closesAt: string, now: number): string {
  const remainingMs = Math.max(0, Date.parse(closesAt) - now);
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours} h ${String(minutes).padStart(2, '0')} min`
    : `${minutes} min ${String(seconds).padStart(2, '0')} s`;
}

function ElectionCard({
  election,
  isMyGroup,
  selectedCandidateId,
  busy,
  now,
  onSelectCandidate,
  onVote,
}: {
  election: CommunityElection;
  isMyGroup: boolean;
  selectedCandidateId: string;
  busy: boolean;
  now: number;
  onSelectCandidate: (candidateId: string) => void;
  onVote: (election: CommunityElection) => void;
}) {
  const isOpen = election.status === 'OUVERTE' && Date.parse(election.closesAt) > now;
  const winnerVotes = election.winner ? election.voteCounts?.[election.winner.id] ?? 0 : 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#F3CFC4] bg-white shadow-sm">
      <div className="flex items-start gap-3 bg-[#FDF2EE] px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#C43914]">
          <Vote className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">Élection du délégué · Groupe {election.groupOrdinal}</p>
          <h3 className="mt-1 font-display font-semibold text-[#1E2430]">
            {isOpen ? 'L’urne virtuelle est ouverte' : election.status === 'EGALITE' ? 'Le scrutin est terminé à égalité' : 'Résultat du scrutin'}
          </h3>
          <p className="mt-1 text-xs text-[#525C6E]">
            {isOpen
              ? `Vote secret · clôture dans ${getTimeRemaining(election.closesAt, now)}`
              : `Vote clôturé le ${new Date(election.closesAt).toLocaleString('fr-FR')}`}
          </p>
        </div>
        {isOpen && <span className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#A82E0E]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#C43914]" />En cours</span>}
      </div>

      <div className="space-y-3 p-5">
        <p className="text-sm leading-relaxed text-[#525C6E]">
          Le groupe a atteint 25 élèves. Chaque membre du groupe dispose d’un bulletin secret. Les choix individuels ne sont jamais affichés.
        </p>
        {isOpen && isMyGroup && !election.hasVoted ? (
          <>
            <fieldset disabled={busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-[#1E2430]">Choisissez une personne candidate</legend>
              {election.candidates.map((candidate) => (
                <label key={candidate.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${selectedCandidateId === candidate.id ? 'border-[#C43914] bg-[#FDF2EE]' : 'border-[#E7E3DD] hover:border-[#F3CFC4]'}`}>
                  <input
                    type="radio"
                    name={`election-${election.id}`}
                    value={candidate.id}
                    checked={selectedCandidateId === candidate.id}
                    onChange={() => onSelectCandidate(candidate.id)}
                    className="h-4 w-4 accent-[#C43914]"
                  />
                  <span className="font-medium text-[#1E2430]">{candidate.nomComplet}</span>
                </label>
              ))}
            </fieldset>
            <button type="button" disabled={busy || !selectedCandidateId} onClick={() => onVote(election)} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Déposer mon bulletin secret
            </button>
          </>
        ) : isOpen && isMyGroup && election.hasVoted ? (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-[#F0FFF4] p-3 text-sm font-medium text-[#166534]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            Votre bulletin est enregistré. Il reste secret jusqu’à la clôture.
          </p>
        ) : isOpen ? (
          <p className="rounded-xl bg-[#FAF9F7] p-3 text-sm text-[#525C6E]">Le vote est réservé aux membres du groupe {election.groupOrdinal}.</p>
        ) : election.status === 'EGALITE' ? (
          <p className="rounded-xl bg-[#FFF7ED] p-3 text-sm text-[#9A3412]">Aucun délégué n’a été nommé : le scrutin est terminé à égalité.</p>
        ) : election.winner ? (
          <div className="flex flex-col gap-3 rounded-xl bg-[#F0FFF4] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#166534]"><CheckCircle2 className="h-5 w-5 shrink-0" />Délégué élu : {election.winner.nomComplet}</p>
            <p className="text-xs text-[#166534]">{winnerVotes} {winnerVotes > 1 ? 'voix' : 'voix'} · résultats publiés</p>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function PostCard({
  post,
  busy,
  onLike,
  onComment,
}: {
  post: CommunityPost;
  busy: boolean;
  onLike: (postId: string) => void;
  onComment: (postId: string, content: string) => Promise<boolean>;
}) {
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const handleComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) return;
    setSubmittingComment(true);
    try {
      if (await onComment(post.id, trimmed)) setComment('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const initials = post.author.nomComplet.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('fr')).join('');

  return (
    <article className="rounded-2xl border border-[#E7E3DD] bg-white shadow-sm">
      <div className="flex items-center gap-3 px-5 pt-5">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF2EE] text-sm font-bold text-[#A82E0E]">{initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1E2430]">{post.author.nomComplet}</p>
          <p className="text-xs text-[#788296]">Délégué · Groupe {post.groupOrdinal} · {new Date(post.createdAt).toLocaleString('fr-FR')}</p>
        </div>
        <UsersRound className="h-4 w-4 shrink-0 text-[#788296]" aria-label="Publication visible dans toute la classe" />
      </div>
      <p className="whitespace-pre-wrap px-5 py-4 text-sm leading-relaxed text-[#303847]">{post.content}</p>
      <div className="mx-5 flex items-center justify-between border-b border-[#EEEAE5] pb-3 text-xs text-[#788296]">
        <span>{post.likeCount} {post.likeCount === 1 ? 'J’aime' : 'J’aime'}</span>
        <span>{post.comments.length} commentaire{post.comments.length === 1 ? '' : 's'}</span>
      </div>
      <div className="flex gap-2 px-4 py-2">
        <button type="button" disabled={busy} onClick={() => onLike(post.id)} aria-pressed={post.likedByMe} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition hover:bg-[#FAF9F7] disabled:opacity-50 ${post.likedByMe ? 'text-[#C43914]' : 'text-[#525C6E]'}`}>
          <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />
          {post.likedByMe ? 'Aimé' : 'J’aime'}
        </button>
        <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-[#525C6E]">
          <MessageCircle className="h-4 w-4" />
          Commenter
        </span>
      </div>
      {post.comments.length > 0 && (
        <ul className="space-y-3 px-5 pb-3">
          {post.comments.map((item) => {
            const commentInitials = item.author.nomComplet.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('fr')).join('');
            return (
              <li key={item.id} className="flex items-start gap-2.5">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F1ED] text-[10px] font-bold text-[#525C6E]">{commentInitials}</span>
                <div className="min-w-0 rounded-2xl bg-[#F3F1ED] px-3.5 py-2.5">
                  <p className="text-xs font-semibold text-[#1E2430]">{item.author.nomComplet}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-[#303847]">{item.content}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={(event) => void handleComment(event)} className="flex items-center gap-2 border-t border-[#EEEAE5] p-4">
        <label className="sr-only" htmlFor={`comment-${post.id}`}>Écrire un commentaire</label>
        <input id={`comment-${post.id}`} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Écrire un commentaire…" className="min-w-0 flex-1 rounded-full border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-2.5 text-sm outline-none transition focus:border-[#C43914] focus:bg-white" />
        <button type="submit" disabled={submittingComment || busy || !comment.trim()} aria-label="Publier le commentaire" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C43914] text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
          {submittingComment ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </article>
  );
}

function GlobalPublicationCard({
  publication,
  busy,
  onLike,
  onComment,
  onAnswer,
  onParticipate,
}: {
  publication: GlobalPublication;
  busy: boolean;
  onLike: (publicationId: string) => void;
  onComment: (publicationId: string, content: string) => Promise<boolean>;
  onAnswer: (publicationId: string, optionIndex: number) => Promise<boolean>;
  onParticipate: (publicationId: string) => Promise<boolean>;
}) {
  const [comment, setComment] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const quiz = publication.quiz;
  const hasAnswered = quiz?.myAnswerIndex !== undefined;
  const showResults = quiz?.responseCounts !== undefined;
  const typeLabel = {
    ANNONCE: 'Annonce officielle',
    LECON: 'Leçon',
    QUIZ: 'Quiz',
    CONCOURS: 'Concours',
    EVENEMENT: 'Événement',
  }[publication.type];

  const handleComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) return;
    setSubmittingComment(true);
    try {
      if (await onComment(publication.id, trimmed)) setComment('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedAnswer === null) return;
    setSubmittingAnswer(true);
    try {
      await onAnswer(publication.id, selectedAnswer);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-[#E7E3DD] bg-white shadow-sm">
      <div className="flex items-center gap-3 px-5 pt-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF2EE] text-[#C43914]">
          {publication.type === 'QUIZ' ? <CircleHelp className="h-5 w-5" /> : publication.type === 'CONCOURS' ? <Trophy className="h-5 w-5" /> : publication.type === 'LECON' ? <BookOpen className="h-5 w-5" /> : publication.type === 'EVENEMENT' ? <CalendarDays className="h-5 w-5" /> : <Megaphone className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1E2430]">{publication.author.nomComplet}</p>
          <p className="text-xs text-[#788296]">{typeLabel} · {new Date(publication.createdAt).toLocaleString('fr-FR')}</p>
        </div>
        <span className="rounded-full bg-[#FDF2EE] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#A82E0E]">Toute la classe</span>
      </div>
      <div className="px-5 py-4">
        <h3 className="font-display text-lg font-semibold text-[#1E2430]">{publication.titre}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#303847]">{publication.contenu}</p>
        {publication.type === 'EVENEMENT' && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2 text-xs text-[#525C6E]">
              {publication.eventStartsAt && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{new Date(publication.eventStartsAt).toLocaleString('fr-FR')}</span>}
              {publication.eventPeriod && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventPeriod}</span>}
              {publication.eventFormat && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventFormat.replace('_', ' ').toLocaleLowerCase('fr')}</span>}
              {publication.eventLieu && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventLieu}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy || publication.isRegisteredForEvent}
                onClick={() => void onParticipate(publication.id)}
                className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:bg-[#FDF2EE] disabled:text-[#A82E0E]"
              >
                <CalendarDays className="h-4 w-4" />
                {publication.isRegisteredForEvent ? 'Inscription enregistrée' : 'Participer à l’événement'}
              </button>
              <span className="text-xs text-[#788296]">
                {publication.eventParticipantCount ?? 0} inscrit(s)
              </span>
            </div>
          </div>
        )}
        {quiz && (
          <form onSubmit={(event) => void handleAnswer(event)} className="mt-5 space-y-3">
            <fieldset disabled={hasAnswered || submittingAnswer || busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-[#1E2430]">
                {hasAnswered ? 'Votre réponse est enregistrée' : 'Choisissez une réponse'}
              </legend>
              {quiz.options.map((option, index) => {
                const count = quiz.responseCounts?.[index] ?? 0;
                const isCorrect = quiz.correctAnswerIndex === index;
                const percentage = quiz.responseCount ? (count / quiz.responseCount) * 100 : 0;
                return (
                  <label key={`${publication.id}-option-${index}`} className={`relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border p-3 text-sm ${showResults && isCorrect ? 'border-emerald-300 bg-emerald-50' : selectedAnswer === index ? 'border-[#C43914] bg-[#FDF2EE]' : 'border-[#E7E3DD] hover:border-[#F3CFC4]'}`}>
                    {showResults && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-emerald-100/70" style={{ width: `${percentage}%` }} />}
                    {!hasAnswered && <input type="radio" name={`quiz-${publication.id}`} checked={selectedAnswer === index} onChange={() => setSelectedAnswer(index)} className="relative h-4 w-4 accent-[#C43914]" />}
                    <span className="relative flex-1 font-medium text-[#1E2430]">{option}</span>
                    {showResults && <span className="relative text-xs text-[#525C6E]">{count} · {Math.round(percentage)}%</span>}
                    {showResults && isCorrect && <CheckCircle2 className="relative h-4 w-4 text-emerald-700" />}
                  </label>
                );
              })}
            </fieldset>
            {!hasAnswered ? (
              <button type="submit" disabled={selectedAnswer === null || submittingAnswer || busy} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
                {submittingAnswer ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Valider ma réponse
              </button>
            ) : (
              <p className="text-xs text-[#788296]">{quiz.responseCount} réponse{quiz.responseCount === 1 ? '' : 's'} · résultats affichés après votre participation</p>
            )}
          </form>
        )}
      </div>
      <div className="mx-5 flex items-center justify-between border-b border-[#EEEAE5] pb-3 text-xs text-[#788296]">
        <span>{publication.likeCount} J’aime</span>
        <span>{publication.comments.length} commentaire{publication.comments.length === 1 ? '' : 's'}</span>
      </div>
      <div className="flex gap-2 px-4 py-2">
        <button type="button" disabled={busy} onClick={() => onLike(publication.id)} aria-pressed={publication.likedByMe} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition hover:bg-[#FAF9F7] disabled:opacity-50 ${publication.likedByMe ? 'text-[#C43914]' : 'text-[#525C6E]'}`}>
          <Heart className={`h-4 w-4 ${publication.likedByMe ? 'fill-current' : ''}`} />{publication.likedByMe ? 'Aimé' : 'J’aime'}
        </button>
        <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-[#525C6E]"><MessageCircle className="h-4 w-4" />Commenter</span>
      </div>
      {publication.comments.length > 0 && (
        <ul className="space-y-3 px-5 pb-3">
          {publication.comments.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F1ED] text-[10px] font-bold text-[#525C6E]">{item.author.nomComplet.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('fr')).join('')}</span>
              <div className="min-w-0 rounded-2xl bg-[#F3F1ED] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-[#1E2430]">{item.author.nomComplet}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-[#303847]">{item.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(event) => void handleComment(event)} className="flex items-center gap-2 border-t border-[#EEEAE5] p-4">
        <label className="sr-only" htmlFor={`comment-${publication.id}`}>Écrire un commentaire</label>
        <input id={`comment-${publication.id}`} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Écrire un commentaire…" className="min-w-0 flex-1 rounded-full border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-2.5 text-sm outline-none transition focus:border-[#C43914] focus:bg-white" />
        <button type="submit" disabled={submittingComment || busy || !comment.trim()} aria-label="Publier le commentaire" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C43914] text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
          {submittingComment ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </article>
  );
}

export function ClassCommunityView() {
  const { http, user, notify } = useApp();
  const [community, setCommunity] = useState<ClassCommunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [postContent, setPostContent] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedCandidates, setSelectedCandidates] = useState<Record<string, string>>({});
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const response = await http.getClassCommunity();
      setCommunity(response.community);
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError, 'Impossible de charger le fil de la classe.'));
    } finally {
      setLoading(false);
    }
  }, [http]);

  useEffect(() => {
    void refresh(true);
    const refreshTimer = window.setInterval(() => void refresh(), 15_000);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      window.clearInterval(refreshTimer);
      window.clearInterval(clockTimer);
    };
  }, [refresh]);

  const currentGroup = community?.groups.find((group) => group.id === community.currentGroupId);
  const currentElection = community?.elections.find((election) => election.groupId === community.currentGroupId && election.status === 'OUVERTE');
  const isCurrentDelegate = Boolean(currentGroup?.delegate?.id && currentGroup.delegate.id === user?.id);

  const handlePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentGroup || !postContent.trim()) return;
    setBusyAction('post');
    try {
      await http.createCommunityPost(currentGroup.id, { content: postContent });
      setPostContent('');
      await refresh();
      notify('Votre actualité a été publiée dans la classe.', 'success');
    } catch (actionError) {
      notify(errorMessage(actionError, 'Publication impossible.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLike = async (postId: string) => {
    setBusyAction(`like-${postId}`);
    try {
      await http.toggleCommunityPostLike(postId);
      await refresh();
    } catch (actionError) {
      notify(errorMessage(actionError, 'Impossible de modifier la réaction.'), 'error');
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
    } catch (actionError) {
      notify(errorMessage(actionError, 'Impossible de publier le commentaire.'), 'error');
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
    } catch (actionError) {
      notify(errorMessage(actionError, 'Impossible d’enregistrer votre réponse.'), 'error');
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
    } catch (actionError) {
      notify(errorMessage(actionError, 'Impossible de rejoindre cet événement.'), 'error');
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
      if (result.accepted) {
        notify('Votre bulletin secret a été enregistré.', 'success');
      } else {
        notify(result.status === 'EGALITE' ? 'Le vote est terminé à égalité.' : 'Le vote est maintenant clôturé.', 'info');
      }
      await refresh();
    } catch (actionError) {
      notify(errorMessage(actionError, 'Impossible de déposer votre bulletin.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#525C6E]"><LoaderCircle className="h-5 w-5 animate-spin text-[#C43914]" />Chargement des actualités de la classe…</div>;
  }

  if (error && !community) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#F3CFC4] bg-white p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-[#C43914]" />
        <p className="mt-3 text-sm text-[#525C6E]">{error}</p>
        <button type="button" onClick={() => void refresh(true)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A82E0E]"><RefreshCw className="h-4 w-4" />Réessayer</button>
      </section>
    );
  }

  if (!community) return null;

  const groupName = currentGroup ? `Groupe ${currentGroup.ordinal}` : 'Groupe à venir';
  const feedItems = [
    ...community.elections
      .filter((election) => election.id !== currentElection?.id)
      .map((election) => ({ kind: 'election' as const, item: election })),
    ...community.posts.map((post) => ({ kind: 'post' as const, item: post })),
    ...community.globalPublications.map((publication) => ({ kind: 'global' as const, item: publication })),
  ].sort((left, right) => {
    const leftDate = left.kind === 'election' ? left.item.startedAt : left.item.createdAt;
    const rightDate = right.kind === 'election' ? right.item.startedAt : right.item.createdAt;
    return rightDate.localeCompare(leftDate);
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#8F280F] to-[#C43914] p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Communauté de classe</p>
        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Actualités · {community.classeNom}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-white/90">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5"><UsersRound className="h-4 w-4" />{groupName} · {currentGroup?.memberCount ?? 0}/25 élèves</span>
          {currentGroup?.delegate && <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5"><ShieldCheck className="h-4 w-4" />Délégué : {currentGroup.delegate.nomComplet}</span>}
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
          Les publications des délégués et de l’administration sont visibles par toute la classe. Tous les élèves peuvent aimer et commenter.
        </p>
      </section>

      {error && <p role="alert" className="rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">{error}</p>}

      {isCurrentDelegate && currentGroup && (
        <form onSubmit={(event) => void handlePost(event)} className="rounded-2xl border border-[#E7E3DD] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF2EE] text-[#C43914]"><ShieldCheck className="h-5 w-5" /></span>
            <div>
              <h3 className="text-sm font-semibold text-[#1E2430]">Publier pour le groupe {currentGroup.ordinal}</h3>
              <p className="text-xs text-[#788296]">Cette actualité sera visible par toute la classe.</p>
            </div>
          </div>
          <label className="sr-only" htmlFor="community-post">Votre actualité</label>
          <textarea id="community-post" rows={3} maxLength={2000} value={postContent} onChange={(event) => setPostContent(event.target.value)} placeholder="Partager une information ou une actualité avec la classe…" className="mt-4 w-full resize-y rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-3 text-sm outline-none transition focus:border-[#C43914] focus:bg-white" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-[#788296]">{postContent.length}/2000</span>
            <button type="submit" disabled={busyAction === 'post' || postContent.trim().length < 2} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
              {busyAction === 'post' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Publier
            </button>
          </div>
        </form>
      )}

      {currentElection && (
        <ElectionCard
          election={currentElection}
          isMyGroup
          selectedCandidateId={selectedCandidates[currentElection.id] ?? currentElection.candidates[0]?.id ?? ''}
          busy={busyAction === `vote-${currentElection.id}`}
          now={now}
          onSelectCandidate={(candidateId) => setSelectedCandidates((previous) => ({ ...previous, [currentElection.id]: candidateId }))}
          onVote={(election) => void handleVote(election)}
        />
      )}

      {feedItems.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#D9D4CC] bg-white px-6 py-12 text-center">
          <MessageCircle className="mx-auto h-9 w-9 text-[#C43914]" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#1E2430]">Le fil de classe commence ici.</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#525C6E]">
            Les publications et les quiz de l’administration apparaîtront ici, ainsi que les actualités des délégués.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {feedItems.map(({ kind, item }) => kind === 'election' ? (
            <ElectionCard
              key={item.id}
              election={item}
              isMyGroup={community.groups.some((group) => group.id === item.groupId && group.isMyGroup)}
              selectedCandidateId={selectedCandidates[item.id] ?? item.candidates[0]?.id ?? ''}
              busy={busyAction === `vote-${item.id}`}
              now={now}
              onSelectCandidate={(candidateId) => setSelectedCandidates((previous) => ({ ...previous, [item.id]: candidateId }))}
              onVote={(election) => void handleVote(election)}
            />
          ) : kind === 'global' ? (
            <GlobalPublicationCard
              key={item.id}
              publication={item}
              busy={busyAction === `like-${item.id}` || busyAction === `comment-${item.id}` || busyAction === `answer-${item.id}` || busyAction === `participate-${item.id}`}
              onLike={(publicationId) => void handleLike(publicationId)}
              onComment={handleComment}
              onAnswer={handleAnswer}
              onParticipate={handleParticipate}
            />
          ) : (
            <PostCard
              key={item.id}
              post={item}
              busy={busyAction === `like-${item.id}` || busyAction === `comment-${item.id}`}
              onLike={(postId) => void handleLike(postId)}
              onComment={handleComment}
            />
          ))}
        </div>
      )}
    </div>
  );
}
