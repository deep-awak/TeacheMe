import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, LoaderCircle, RefreshCw } from 'lucide-react';
import type { StudentAssessment } from '@teachme/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';

function AssessmentCard({
  assessment,
  onSubmit,
}: {
  assessment: StudentAssessment;
  onSubmit: (id: string, answers: number[]) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Array<number | null>>(
    () => assessment.questions.map(() => null),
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
    <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
      <div className="flex items-start gap-3">
        <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-[#C43914]" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">{assessment.matiere} · {assessment.classeNom}</p>
          <h4 className="mt-1 font-display text-lg font-semibold text-[#1E2430]">{assessment.titre}</h4>
          <p className="mt-1 text-xs text-[#788296]">
            Du {new Date(assessment.startsAt).toLocaleString('fr-FR')} au {new Date(assessment.endsAt).toLocaleString('fr-FR')}
          </p>
        </div>
      </div>

      {assessment.myAttempt ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />Résultat : {assessment.myAttempt.score}/{assessment.myAttempt.total} · tentative envoyée le {new Date(assessment.myAttempt.submittedAt).toLocaleString('fr-FR')}
        </p>
      ) : assessment.questions.length > 0 && isOpen ? (
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-[#525C6E]">{assessment.consigne}</p>
          {assessment.questions.map((question, questionIndex) => (
            <fieldset key={questionIndex} className="space-y-2 rounded-xl border border-[#E7E3DD] p-4">
              <legend className="px-1 text-sm font-semibold text-[#1E2430]">{questionIndex + 1}. {question.enonce}</legend>
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className="flex items-center gap-2 text-sm text-[#303847]">
                  <input type="radio" name={`${assessment.id}-question-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers((previous) => previous.map((answer, index) => index === questionIndex ? optionIndex : answer))} className="accent-[#C43914]" />
                  {option}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit" disabled={busy || answers.some((answer) => answer === null)} className="rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Envoi…' : 'Soumettre ma tentative'}
          </button>
          <p className="text-xs text-[#788296]">Une seule tentative est autorisée. Le score s’affichera après l’envoi.</p>
        </form>
      ) : (
        <p className="mt-4 rounded-xl bg-[#FAF9F7] px-4 py-3 text-sm text-[#525C6E]">
          {now < startsAt ? `L’examen ouvrira le ${new Date(assessment.startsAt).toLocaleString('fr-FR')}.` : 'La période de cet examen est terminée.'}
        </p>
      )}
    </article>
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
  const loadAssessments = () => assessmentsQuery.refetch();

  const submitAssessment = async (id: string, answers: number[]) => {
    try {
      await http.submitAssessment(id, answers);
      await queryClient.invalidateQueries({ queryKey: assessmentsKey });
      notify('Votre tentative a été enregistrée.', 'success');
    } catch (submitError) {
      notify(submitError instanceof HttpApiError ? submitError.message : 'Envoi de la tentative impossible.', 'error');
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="font-display text-lg font-semibold text-[#1E2430]">Examens planifiés</h3>
      {error && assessmentsQuery.data && (
        <p role="alert" className="rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">
          Actualisation impossible : {error}
        </p>
      )}
      {error && !assessmentsQuery.data ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">
          <span>{error}</span><button type="button" onClick={() => void loadAssessments()} className="inline-flex items-center gap-2 font-semibold"><RefreshCw className="h-4 w-4" />Réessayer</button>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-[#525C6E]"><LoaderCircle className="h-4 w-4 animate-spin" />Chargement des examens…</div>
      ) : assessments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#D9D4CC] bg-white p-4 text-sm text-[#525C6E]">Aucun examen planifié pour cette classe.</p>
      ) : (
        assessments.map((assessment) => <AssessmentCard key={assessment.id} assessment={assessment} onSubmit={submitAssessment} />)
      )}
    </section>
  );
}
