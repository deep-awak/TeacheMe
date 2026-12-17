import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2 } from 'lucide-react';
import type { StudentAssessment } from '@/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ErrorState,
  FeedbackAlert,
  LoadingState,
} from '@/components/ui';

function AssessmentCard({
  assessment,
  onSubmit,
}: {
  assessment: StudentAssessment;
  onSubmit: (id: string, answers: number[]) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    assessment.questions.map(() => null),
  );
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  const startsAt = Date.parse(assessment.startsAt);
  const endsAt = Date.parse(assessment.endsAt);
  const isOpen = now >= startsAt && now <= endsAt;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submittedAnswers: number[] = [];
    for (const answer of answers) {
      if (answer === null) return;
      submittedAnswers.push(answer);
    }
    setBusy(true);
    try {
      await onSubmit(assessment.id, submittedAnswers);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
              {assessment.matiere} · {assessment.classeNom}
            </p>
            <h4 className="mt-1 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">
              {assessment.titre}
            </h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Du {new Date(assessment.startsAt).toLocaleString('fr-FR')} au{' '}
              {new Date(assessment.endsAt).toLocaleString('fr-FR')}
            </p>
          </div>
        </div>

        {assessment.myAttempt ? (
          <FeedbackAlert tone="success">
            <span className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Résultat : {assessment.myAttempt.score}/{assessment.myAttempt.total} · tentative envoyée le{' '}
              {new Date(assessment.myAttempt.submittedAt).toLocaleString('fr-FR')}
            </span>
          </FeedbackAlert>
        ) : assessment.questions.length > 0 && isOpen ? (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            <p className="text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">{assessment.consigne}</p>
            {assessment.questions.map((question, questionIndex) => (
              <fieldset key={questionIndex} className="space-y-2 rounded-xl border border-border p-4">
                <legend className="px-1 text-sm font-semibold text-foreground">
                  {questionIndex + 1}. {question.enonce}
                </legend>
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                    <input
                      type="radio"
                      name={`${assessment.id}-question-${questionIndex}`}
                      checked={answers[questionIndex] === optionIndex}
                      onChange={() =>
                        setAnswers((previous) =>
                          previous.map((answer, index) => (index === questionIndex ? optionIndex : answer)),
                        )
                      }
                      className="accent-primary"
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ))}
            <Button type="submit" className="min-h-12 rounded-xl px-6 py-3" disabled={busy || answers.some((answer) => answer === null)}>
              {busy ? 'Envoi…' : 'Soumettre ma tentative'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Une seule tentative est autorisée. Le score s’affichera après l’envoi.
            </p>
          </form>
        ) : (
          <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
            {now < startsAt
              ? `L’examen ouvrira le ${new Date(assessment.startsAt).toLocaleString('fr-FR')}.`
              : 'La période de cet examen est terminée.'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function ClassAssessmentsPanel() {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();
  const assessmentsKey = queryKeys.privateData(user?.id ?? '', 'assessments');
  const assessmentsQuery = useQuery({
    queryKey: assessmentsKey,
    queryFn: async () => (await http.listClassAssessments()).assessments,
    enabled: Boolean(user?.id),
  });
  const assessments = assessmentsQuery.data ?? [];
  const loading = assessmentsQuery.isPending;
  const error = assessmentsQuery.error ? 'Impossible de charger les examens.' : null;

  const submitAssessment = async (id: string, answers: number[]) => {
    try {
      await http.submitAssessment(id, answers);
      await queryClient.invalidateQueries({ queryKey: assessmentsKey });
      notify('Votre tentative a été enregistrée.', 'success');
    } catch (submitError) {
      notify(
        submitError instanceof HttpApiError ? submitError.message : 'Envoi de la tentative impossible.',
        'error',
      );
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">Examens planifiés</h3>
      {error && assessmentsQuery.data && (
        <FeedbackAlert tone="error">Actualisation impossible : {error}</FeedbackAlert>
      )}
      {error && !assessmentsQuery.data ? (
        <ErrorState message={error} onRetry={() => void assessmentsQuery.refetch()} />
      ) : loading ? (
        <LoadingState label="Chargement des examens…" compact />
      ) : assessments.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Aucun examen planifié pour cette classe.
          </CardContent>
        </Card>
      ) : (
        assessments.map((assessment) => (
          <AssessmentCard key={assessment.id} assessment={assessment} onSubmit={submitAssessment} />
        ))
      )}
    </section>
  );
}
