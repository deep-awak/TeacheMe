import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Download, GraduationCap, Send } from 'lucide-react';
import { CreateAssignmentSchema, type AdminAssignment, type AdminAssignmentSubmission, type SchoolClass } from '@teachme/shared';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input, LoadingState, NativeSelect, Textarea } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';

function SubmissionGradeCard({
  assignment,
  submission,
  onGrade,
}: {
  assignment: AdminAssignment;
  submission: AdminAssignmentSubmission;
  onGrade: (submissionId: string, score: number, feedback: string) => Promise<void>;
}) {
  const { http } = useApp();
  const [score, setScore] = useState(String(submission.score ?? ''));
  const [feedback, setFeedback] = useState(submission.feedback ?? '');
  const [busy, setBusy] = useState(false);

  const handleGrade = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericScore = Number(score);
    if (!Number.isInteger(numericScore) || numericScore < 0 || numericScore > assignment.maxScore) return;
    setBusy(true);
    try {
      await onGrade(submission.id, numericScore, feedback);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-foreground">{submission.studentName}</p>
          <p className="text-xs text-muted-foreground">
            Remis le {new Date(submission.submittedAt).toLocaleString('fr-FR')} · {submission.fileName}
          </p>
        </div>
        <a href={http.getAdminAssignmentSubmissionDownloadUrl(submission.id)} className="inline-flex items-center gap-2 text-sm font-semibold text-accent-foreground underline">
          <Download className="h-4 w-4" /> Ouvrir la copie
        </a>
      </div>
      <form onSubmit={(event) => void handleGrade(event)} className="grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
        <FormField label={`Note / ${assignment.maxScore}`} htmlFor={`grade-${submission.id}`}>
          <Input
            id={`grade-${submission.id}`}
            type="number"
            min={0}
            max={assignment.maxScore}
            step={1}
            required
            value={score}
            onChange={(event) => setScore(event.target.value)}
          />
        </FormField>
        <FormField label="Appréciation" htmlFor={`feedback-${submission.id}`}>
          <Textarea
            id={`feedback-${submission.id}`}
            rows={2}
            maxLength={1200}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Commentaire pour l’élève (facultatif)"
          />
        </FormField>
        <Button type="submit" disabled={busy || score === ''}>
          <GraduationCap className="h-4 w-4" /> {busy ? 'Enregistrement…' : 'Enregistrer la note'}
        </Button>
      </form>
    </div>
  );
}

export function AdminAssignmentsPanel({ classes }: { classes: SchoolClass[] }) {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();
  const assignmentsKey = queryKeys.privateData(user?.id ?? '', 'admin-assignments');
  const assignmentsQuery = useQuery({
    queryKey: assignmentsKey,
    queryFn: async () => (await http.listAdminAssignments()).assignments,
    enabled: Boolean(user?.id),
  });
  const [classeId, setClasseId] = useState(classes[0]?.id ?? '');
  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [consigne, setConsigne] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [maxScore, setMaxScore] = useState('20');
  const [busy, setBusy] = useState(false);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = CreateAssignmentSchema.safeParse({
      classeId,
      titre,
      matiere,
      consigne,
      dueAt: dueAt ? new Date(dueAt).toISOString() : '',
      maxScore: Number(maxScore),
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Vérifiez les données du devoir.', 'error');
      return;
    }
    setBusy(true);
    try {
      await http.createAssignment(parsed.data);
      setTitre('');
      setMatiere('');
      setConsigne('');
      setDueAt('');
      await queryClient.invalidateQueries({ queryKey: assignmentsKey });
      notify('Le devoir est maintenant disponible pour les élèves de la classe.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création du devoir impossible.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const gradeSubmission = async (submissionId: string, score: number, feedback: string) => {
    try {
      await http.gradeAssignmentSubmission(submissionId, score, feedback);
      await queryClient.invalidateQueries({ queryKey: assignmentsKey });
      notify('La correction a été enregistrée.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Enregistrement de la note impossible.', 'error');
      throw error;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-display font-semibold">Créer un devoir</CardTitle>
          <CardDescription>Les élèves peuvent remettre ou remplacer leur fichier jusqu’à la date limite. Les formats acceptés sont PDF, image et texte (20 Mo maximum).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void handleCreate(event)} className="space-y-4">
            <FormField label="Classe" htmlFor="assignment-class">
              <NativeSelect id="assignment-class" required value={classeId} onChange={(event) => setClasseId(event.target.value)}>
                <option value="">Choisir une classe</option>
                {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} · {schoolClass.niveau}</option>)}
              </NativeSelect>
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input required minLength={4} maxLength={120} value={titre} onChange={(event) => setTitre(event.target.value)} placeholder="Titre du devoir" />
              <Input required minLength={2} maxLength={60} value={matiere} onChange={(event) => setMatiere(event.target.value)} placeholder="Matière" />
            </div>
            <Textarea required minLength={10} maxLength={1200} rows={3} value={consigne} onChange={(event) => setConsigne(event.target.value)} placeholder="Consignes du devoir" />
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Date limite" htmlFor="assignment-due-at">
                <Input id="assignment-due-at" type="datetime-local" required value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
              </FormField>
              <FormField label="Barème maximal" htmlFor="assignment-max-score">
                <Input id="assignment-max-score" type="number" min={1} max={1000} step={1} required value={maxScore} onChange={(event) => setMaxScore(event.target.value)} />
              </FormField>
            </div>
            <Button type="submit" disabled={busy || classes.length === 0}>
              <Send className="h-4 w-4" /> {busy ? 'Création…' : 'Publier le devoir'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-foreground">Copies à corriger</h3>
        {assignmentsQuery.isPending ? <LoadingState label="Chargement des remises…" compact /> : assignmentsQuery.error ? (
          <Card><CardContent className="text-sm text-destructive">Impossible de charger les remises. Rechargez la page pour réessayer.</CardContent></Card>
        ) : (assignmentsQuery.data ?? []).length === 0 ? (
          <Card><CardContent className="text-sm text-muted-foreground">Aucun devoir n’a encore été créé.</CardContent></Card>
        ) : (assignmentsQuery.data ?? []).map((assignment) => (
          <Card key={assignment.id}>
            <CardHeader>
              <CardTitle className="text-base">{assignment.titre} · {assignment.classeNom}</CardTitle>
              <CardDescription>{assignment.matiere} · Échéance : {new Date(assignment.dueAt).toLocaleString('fr-FR')} · /{assignment.maxScore}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {assignment.submissions.length === 0 ? <p className="text-sm text-muted-foreground">Aucune copie remise pour le moment.</p> : assignment.submissions.map((submission) => (
                <SubmissionGradeCard key={submission.id} assignment={assignment} submission={submission} onGrade={gradeSubmission} />
              ))}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}