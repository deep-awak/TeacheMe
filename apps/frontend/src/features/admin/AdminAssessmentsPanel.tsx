import { useState, type FormEvent } from 'react';
import { CreateAssessmentSchema, type CreateAssessmentInput, type SchoolClass } from '@teachme/shared';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';

type DraftQuestion = CreateAssessmentInput['questions'][number];

const blankQuestion = (): DraftQuestion => ({
  enonce: '',
  options: ['', '', '', ''],
  correctIndex: 0,
});

export function AdminAssessmentsPanel({ classes }: { classes: SchoolClass[] }) {
  const { http, notify } = useApp();
  const [classeId, setClasseId] = useState('');
  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [consigne, setConsigne] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [questions, setQuestions] = useState<DraftQuestion[]>([blankQuestion()]);
  const [busy, setBusy] = useState(false);

  const updateQuestion = (index: number, update: (question: DraftQuestion) => DraftQuestion) => {
    setQuestions((previous) => previous.map((question, itemIndex) => itemIndex === index ? update(question) : question));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = CreateAssessmentSchema.safeParse({
      classeId,
      titre,
      matiere,
      consigne,
      startsAt: startsAt ? new Date(startsAt).toISOString() : '',
      endsAt: endsAt ? new Date(endsAt).toISOString() : '',
      questions,
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Vérifiez les données de l’examen.', 'error');
      return;
    }

    setBusy(true);
    try {
      await http.createAssessment(parsed.data);
      setTitre('');
      setMatiere('');
      setConsigne('');
      setStartsAt('');
      setEndsAt('');
      setQuestions([blankQuestion()]);
      notify('L’examen planifié est disponible pour les élèves de cette classe.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création de l’examen impossible.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#E7E3DD] bg-white p-6">
      <div>
        <h3 className="font-display text-base font-semibold text-[#1E2430]">Planifier un examen</h3>
        <p className="mt-1 text-sm text-[#525C6E]">QCM corrigé automatiquement, ouvert sur une période définie et limité à une tentative par élève.</p>
      </div>
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
        <label className="block text-xs font-medium text-[#525C6E]">Classe
          <select required value={classeId} onChange={(event) => setClasseId(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
            <option value="">Choisir une classe</option>
            {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} · {schoolClass.niveau}</option>)}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required minLength={4} maxLength={120} value={titre} onChange={(event) => setTitre(event.target.value)} placeholder="Titre de l’examen" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <input required minLength={2} maxLength={60} value={matiere} onChange={(event) => setMatiere(event.target.value)} placeholder="Matière" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </div>
        <textarea required minLength={10} maxLength={1200} rows={2} value={consigne} onChange={(event) => setConsigne(event.target.value)} placeholder="Consignes pour les élèves" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium text-[#525C6E]">Ouverture
            <input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="mt-1 block w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-[#525C6E]">Clôture
            <input required type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="mt-1 block w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          </label>
        </div>
        <div className="space-y-3">
          {questions.map((question, questionIndex) => (
            <fieldset key={questionIndex} className="space-y-2 rounded-xl border border-[#E7E3DD] p-4">
              <legend className="px-1 text-sm font-semibold text-[#1E2430]">Question {questionIndex + 1} — 1 point</legend>
              <textarea required minLength={5} maxLength={1000} rows={2} value={question.enonce} onChange={(event) => updateQuestion(questionIndex, (item) => ({ ...item, enonce: event.target.value }))} placeholder="Énoncé" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className="flex items-center gap-2">
                  <input type="radio" name={`correct-${questionIndex}`} checked={question.correctIndex === optionIndex} onChange={() => updateQuestion(questionIndex, (item) => ({ ...item, correctIndex: optionIndex }))} className="accent-[#C43914]" />
                  <input required minLength={1} maxLength={200} value={option} onChange={(event) => updateQuestion(questionIndex, (item) => ({ ...item, options: item.options.map((value, index) => index === optionIndex ? event.target.value : value) }))} placeholder={`Réponse ${optionIndex + 1}`} className="min-w-0 flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
                </label>
              ))}
              {questions.length > 1 && <button type="button" onClick={() => setQuestions((previous) => previous.filter((_, index) => index !== questionIndex))} className="text-xs font-semibold text-[#A82E0E]">Supprimer cette question</button>}
            </fieldset>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={questions.length >= 20} onClick={() => setQuestions((previous) => [...previous, blankQuestion()])} className="rounded-lg border border-[#E7E3DD] px-4 py-2 text-sm font-semibold text-[#525C6E] disabled:opacity-50">Ajouter une question</button>
          <button type="submit" disabled={busy || classes.length === 0} className="rounded-lg bg-[#C43914] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Création…' : 'Planifier l’examen'}</button>
        </div>
      </form>
    </section>
  );
}
