import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Heart, LoaderCircle, MessageCircle, Send } from 'lucide-react';
import { ProfileAvatar } from '@/components/ui/ProfileAvatar';
import type { GlobalPublication } from '@teachme/shared';
import { PublicationMedia } from '@/features/community/PublicationMedia';

type Props = {
  publication: GlobalPublication;
  busy: boolean;
  onLike: (id: string) => void;
  onComment: (id: string, content: string) => Promise<boolean>;
  onAnswer: (id: string, optionIndex: number) => Promise<boolean>;
  onParticipate: (id: string) => Promise<boolean>;
};

export function GlobalPublicationCard({ publication, busy, onLike, onComment, onAnswer, onParticipate }: Props) {
  const [comment, setComment] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const quiz = publication.quiz;
  const hasAnswered = quiz?.myAnswerIndex !== undefined;
  const showResults = quiz?.responseCounts !== undefined;
  const typeLabel = {
    ANNONCE: 'Annonce officielle', LECON: 'Leçon', QUIZ: 'Quiz',
    CONCOURS: 'Concours', EVENEMENT: 'Événement',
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
        <ProfileAvatar avatarId={publication.author.avatarId} name={publication.author.nomComplet} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1E2430]">{publication.author.nomComplet}</p>
          <p className="text-xs text-[#788296]">{typeLabel} · {new Date(publication.createdAt).toLocaleString('fr-FR')}</p>
        </div>
        <span className="rounded-full bg-[#FDF2EE] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#A82E0E]">{publication.classeNom ? `Classe ${publication.classeNom}` : 'Toutes les classes'}</span>
      </div>
      <div className="px-5 py-4">
        <h3 className="font-display text-lg font-semibold text-[#1E2430]">{publication.titre}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#303847]">{publication.contenu}</p>
        <div className="mt-4"><PublicationMedia imageKey={publication.imageKey} videoId={publication.videoId} title={publication.titre} /></div>
        {publication.type === 'EVENEMENT' && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2 text-xs text-[#525C6E]">
              {publication.eventStartsAt && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{new Date(publication.eventStartsAt).toLocaleString('fr-FR')}</span>}
              {publication.eventPeriod && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventPeriod}</span>}
              {publication.eventFormat && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventFormat.replace('_', ' ').toLocaleLowerCase('fr')}</span>}
              {publication.eventLieu && <span className="rounded-full bg-[#FAF9F7] px-3 py-1.5">{publication.eventLieu}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || publication.isRegisteredForEvent} onClick={() => void onParticipate(publication.id)} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:bg-[#FDF2EE] disabled:text-[#A82E0E]">
                <CalendarDays className="h-4 w-4" />{publication.isRegisteredForEvent ? 'Inscription enregistrée' : 'Participer à l’événement'}
              </button>
              <span className="text-xs text-[#788296]">{publication.eventParticipantCount ?? 0} inscrit(s)</span>
            </div>
          </div>
        )}
        {quiz && (
          <form onSubmit={(event) => void handleAnswer(event)} className="mt-5 space-y-3">
            <fieldset disabled={hasAnswered || submittingAnswer || busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-[#1E2430]">{hasAnswered ? 'Votre réponse est enregistrée' : 'Choisissez une réponse'}</legend>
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
                {submittingAnswer ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Valider ma réponse
              </button>
            ) : <p className="text-xs text-[#788296]">{quiz.responseCount} réponse{quiz.responseCount === 1 ? '' : 's'} · résultats affichés après votre participation</p>}
          </form>
        )}
        {publication.type === 'CONCOURS' && publication.contestGroupScores && publication.contestGroupScores.length > 0 && (
          <section aria-label="Classement du concours entre groupes" className="mt-5 rounded-xl bg-[#FAF9F7] p-4">
            <h4 className="text-sm font-semibold text-[#1E2430]">Classement des groupes · bonnes réponses</h4>
            <ol className="mt-2 space-y-1.5">
              {publication.contestGroupScores.map((group, index) => (
                <li key={group.ordinal} className="flex items-center justify-between text-sm text-[#525C6E]">
                  <span>{index + 1}. Groupe {group.ordinal}</span><strong className="text-[#A82E0E]">{group.score} pt</strong>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      <div className="mx-5 flex items-center justify-between border-b border-[#EEEAE5] pb-3 text-xs text-[#788296]">
        <span>{publication.likeCount} J’aime</span><span>{publication.comments.length} commentaire{publication.comments.length === 1 ? '' : 's'}</span>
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
              <ProfileAvatar avatarId={item.author.avatarId} name={item.author.nomComplet} size="sm" />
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
