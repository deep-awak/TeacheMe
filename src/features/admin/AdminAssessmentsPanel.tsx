import { useState, type FormEvent } from 'react';
import { CreateAssessmentSchema, type CreateAssessmentInput, type SchoolClass } from '../../../../api_teachme/packages/shared/src';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  NativeSelect,
  Textarea,
} from '@/components/ui';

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
    setQuestions((previous) =>
      previous.map((question, itemIndex) => (itemIndex === index ? update(question) : question)),
    );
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
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">Planifier un examen</CardTitle>
        <CardDescription>
          QCM corrigé automatiquement, ouvert sur une période définie et limité à une tentative par élève.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <FormField label="Classe" htmlFor="assessment-class">
            <NativeSelect
              id="assessment-class"
              required
              value={classeId}
              onChange={(event) => setClasseId(event.target.value)}
            >
              <option value="">Choisir une classe</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.nom} · {schoolClass.niveau}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              required
              minLength={4}
              maxLength={120}
              value={titre}
              onChange={(event) => setTitre(event.target.value)}
              placeholder="Titre de l’examen"
            />
            <Input
              required
              minLength={2}
              maxLength={60}
              value={matiere}
              onChange={(event) => setMatiere(event.target.value)}
              placeholder="Matière"
            />
          </div>

          <Textarea
            required
            minLength={10}
            maxLength={1200}
            rows={2}
            value={consigne}
            onChange={(event) => setConsigne(event.target.value)}
            placeholder="Consignes pour les élèves"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Ouverture" htmlFor="assessment-starts">
              <Input
                id="assessment-starts"
                required
                type="datetime-local"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </FormField>
            <FormField label="Clôture" htmlFor="assessment-ends">
              <Input
                id="assessment-ends"
                required
                type="datetime-local"
                value={endsAt}
                onChange={(event) => setEndsAt(event.target.value)}
              />
            </FormField>
          </div>

          <div className="space-y-3">
            {questions.map((question, questionIndex) => (
              <fieldset key={questionIndex} className="space-y-2 rounded-xl border border-border p-4">
                <legend className="px-1 text-sm font-semibold text-foreground">
                  Question {questionIndex + 1} — 1 point
                </legend>
                <Textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={2}
                  value={question.enonce}
                  onChange={(event) =>
                    updateQuestion(questionIndex, (item) => ({ ...item, enonce: event.target.value }))
                  }
                  placeholder="Énoncé"
                />
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${questionIndex}`}
                      checked={question.correctIndex === optionIndex}
                      onChange={() =>
                        updateQuestion(questionIndex, (item) => ({ ...item, correctIndex: optionIndex }))
                      }
                      className="accent-primary"
                    />
                    <Input
                      required
                      minLength={1}
                      maxLength={200}
                      value={option}
                      onChange={(event) =>
                        updateQuestion(questionIndex, (item) => ({
                          ...item,
                          options: item.options.map((value, index) =>
                            index === optionIndex ? event.target.value : value,
                          ),
                        }))
                      }
                      placeholder={`Réponse ${optionIndex + 1}`}
                      className="flex-1"
                    />
                  </label>
                ))}
                {questions.length > 1 && (
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    onClick={() =>
                      setQuestions((previous) => previous.filter((_, index) => index !== questionIndex))
                    }
                    className="px-0 text-accent-foreground"
                  >
                    Supprimer cette question
                  </Button>
                )}
              </fieldset>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={questions.length >= 20}
              onClick={() => setQuestions((previous) => [...previous, blankQuestion()])}
            >
              Ajouter une question
            </Button>
            <Button type="submit" disabled={busy || classes.length === 0}>
              {busy ? 'Création…' : 'Planifier l’examen'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
