import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Heart, LoaderCircle, MessageCircle, Send } from 'lucide-react';
import type { GlobalPublication } from '@/shared';
import { PublicationMedia } from '@/features/community/PublicationMedia';
import { Button, Card, Input, ProfileAvatar, Separator } from '@/components/ui';

type Props = {
  publication: GlobalPublication;
  busy: boolean;
  onLike: (id: string) => void;
  onComment: (id: string, content: string) => Promise<boolean>;
  onAnswer: (id: string, optionIndex: number) => Promise<boolean>;
  onParticipate: (id: string) => Promise<boolean>;
};

export function GlobalPublicationCard({
  publication,
  busy,
  onLike,
  onComment,
  onAnswer,
  onParticipate,
}: Props) {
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
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-3 px-5 pt-5">
        <ProfileAvatar avatarId={publication.author.avatarId} name={publication.author.nomComplet} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {publication.author.nomComplet}
          </p>
          <p className="text-xs text-muted-foreground">
            {typeLabel} · {publication.classeNom ? `Classe ${publication.classeNom}` : 'Toutes les classes'} ·{' '}
            {new Date(publication.createdAt).toLocaleString('fr-FR')}
          </p>
        </div>
      </div>

      <div className="px-5 py-4">
        <h3 className="font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">{publication.titre}</h3>
        <p className="mt-2 whitespace-pre-wrap text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-foreground">
          {publication.contenu}
        </p>
        <div className="mt-4">
          <PublicationMedia
            imageKey={publication.imageKey}
            videoId={publication.videoId}
            title={publication.titre}
          />
        </div>

        {publication.type === 'EVENEMENT' && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-muted-foreground">
              {[
                publication.eventStartsAt
                  ? new Date(publication.eventStartsAt).toLocaleString('fr-FR')
                  : null,
                publication.eventPeriod ?? null,
                publication.eventFormat
                  ? publication.eventFormat.replace('_', ' ').toLocaleLowerCase('fr')
                  : null,
                publication.eventLieu ?? null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="sm"
                variant={publication.isRegisteredForEvent ? 'outline' : 'default'}
                disabled={busy || publication.isRegisteredForEvent}
                onClick={() => void onParticipate(publication.id)}
                className="min-h-12 rounded-xl px-6 py-3 text-sm"
              >
                <CalendarDays className="h-4 w-4" />
                <span>
                  {publication.isRegisteredForEvent ? 'Inscription enregistrée' : 'Participer à l’événement'}
                </span>
              </Button>
              <span className="text-xs tabular-nums text-muted-foreground">
                {publication.eventParticipantCount ?? 0} inscrit(s)
              </span>
            </div>
          </div>
        )}

        {quiz && (
          <form onSubmit={(event) => void handleAnswer(event)} className="mt-5 space-y-3">
            <fieldset disabled={hasAnswered || submittingAnswer || busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-foreground">
                {hasAnswered ? 'Votre réponse est enregistrée' : 'Choisissez une réponse'}
              </legend>
              {quiz.options.map((option, index) => {
                const count = quiz.responseCounts?.[index] ?? 0;
                const isCorrect = quiz.correctAnswerIndex === index;
                const percentage = quiz.responseCount ? (count / quiz.responseCount) * 100 : 0;
                return (
                  <label
                    key={`${publication.id}-option-${index}`}
                    className={`relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border p-3 text-sm ${showResults && isCorrect
                      ? 'border-emerald-300 bg-emerald-50'
                      : selectedAnswer === index
                        ? 'border-primary bg-accent'
                        : 'border-border hover:border-primary/40'
                      }`}
                  >
                    {showResults && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 bg-emerald-100/70"
                        style={{ width: `${percentage}%` }}
                      />
                    )}
                    {!hasAnswered && (
                      <input
                        type="radio"
                        name={`quiz-${publication.id}`}
                        checked={selectedAnswer === index}
                        onChange={() => setSelectedAnswer(index)}
                        className="relative h-4 w-4 accent-primary"
                      />
                    )}
                    <span className="relative flex-1 font-medium text-foreground">{option}</span>
                    {showResults && (
                      <span className="relative text-xs tabular-nums text-muted-foreground">
                        {count} · {Math.round(percentage)}%
                      </span>
                    )}
                    {showResults && isCorrect && (
                      <CheckCircle2 className="relative h-4 w-4 text-emerald-700" />
                    )}
                  </label>
                );
              })}
            </fieldset>
            {!hasAnswered ? (
              <Button
                type="submit"
                disabled={selectedAnswer === null || submittingAnswer || busy}
                className="min-h-12 rounded-xl px-6 py-3"
              >
                {submittingAnswer ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>Valider ma réponse</span>
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">
                {quiz.responseCount} réponse{quiz.responseCount === 1 ? '' : 's'} · résultats affichés après votre participation
              </p>
            )}
          </form>
        )}

        {publication.type === 'CONCOURS' &&
          publication.contestGroupScores &&
          publication.contestGroupScores.length > 0 && (
            <section
              aria-label="Classement du concours entre groupes"
              className="mt-5 rounded-xl bg-muted/60 p-4"
            >
              <h4 className="text-sm font-semibold text-foreground">
                Classement des groupes · bonnes réponses
              </h4>
              <ol className="mt-2 space-y-1.5">
                {publication.contestGroupScores.map((group, index) => (
                  <li key={group.ordinal} className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>
                      {index + 1}. Groupe {group.ordinal}
                    </span>
                    <strong className="tabular-nums text-accent-foreground">{group.score} pt</strong>
                  </li>
                ))}
              </ol>
            </section>
          )}
      </div>

      <div className="mx-5 flex items-center justify-between pb-3 text-xs text-muted-foreground">
        <span>{publication.likeCount} J’aime</span>
        <span>
          {publication.comments.length} commentaire{publication.comments.length === 1 ? '' : 's'}
        </span>
      </div>
      <Separator />

      <div className="flex gap-2 px-4 py-1.5">
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => onLike(publication.id)}
          aria-pressed={publication.likedByMe}
          className={`flex-1 ${publication.likedByMe ? 'text-primary hover:text-primary' : ''}`}
        >
          <Heart className={`h-4 w-4 ${publication.likedByMe ? 'fill-current' : ''}`} />
          <span>{publication.likedByMe ? 'Aimé' : 'J’aime'}</span>
        </Button>
        <div className="inline-flex flex-1 items-center justify-center gap-2 py-2 text-sm font-medium text-muted-foreground">
          <MessageCircle className="h-4 w-4" />
          <span>Commenter</span>
        </div>
      </div>

      {publication.comments.length > 0 && (
        <ul className="space-y-3 px-5 pb-3 pt-1">
          {publication.comments.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <ProfileAvatar avatarId={item.author.avatarId} name={item.author.nomComplet} size="sm" />
              <div className="min-w-0 rounded-2xl bg-muted px-3.5 py-2.5">
                <p className="text-xs font-semibold text-foreground">{item.author.nomComplet}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground">
                  {item.content}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Separator />
      <form onSubmit={(event) => void handleComment(event)} className="flex items-center gap-2 p-4">
        <label className="sr-only" htmlFor={`comment-${publication.id}`}>
          Écrire un commentaire
        </label>
        <Input
          id={`comment-${publication.id}`}
          maxLength={500}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Écrire un commentaire…"
          className="flex-1"
        />
        <Button
          type="submit"
          size="icon"
          disabled={submittingComment || busy || !comment.trim()}
          aria-label="Publier le commentaire"
        >
          {submittingComment ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </Card>
  );
}
