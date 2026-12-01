import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardList, Download, Upload } from 'lucide-react';
import type { StudentAssignment } from '@teachme/shared';
import { Button, Card, CardContent, ErrorState, FeedbackAlert, LoadingState } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';

function AssignmentCard({ assignment, onSubmit }: {
  assignment: StudentAssignment;
  onSubmit: (id: string, file: File) => Promise<void>;
}) {
  const { notify, http } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const isOpen = Date.now() <= Date.parse(assignment.dueAt);
  const submission = assignment.mySubmission;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      notify('Sélectionnez un fichier à remettre.', 'error');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      notify('Le fichier ne peut pas dépasser 20 Mo.', 'error');
      return;
    }
    setBusy(true);
    const form = event.currentTarget;
    try {
      await onSubmit(assignment.id, file);
      setFile(null);
      form.reset();
    } catch {
      // L’erreur est affichée par le composant parent.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <ClipboardList className="mt-1 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
              {assignment.matiere} · {assignment.classeNom} · Barème /{assignment.maxScore}
            </p>
            <h4 className="mt-1 font-display text-lg font-semibold text-foreground">{assignment.titre}</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              À remettre avant le {new Date(assignment.dueAt).toLocaleString('fr-FR')}
            </p>
          </div>
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{assignment.consigne}</p>

        {submission && (
          <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">
                Remis le {new Date(submission.submittedAt).toLocaleString('fr-FR')} · {submission.fileName}
              </p>
              <a
                href={http.getAssignmentSubmissionDownloadUrl(assignment.id)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-accent-foreground underline"
              >
                <Download className="h-4 w-4" /> Télécharger ma remise
              </a>
            </div>
            {submission.score !== null && (
              <FeedbackAlert tone="success">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  Note : {submission.score}/{assignment.maxScore}
                </span>
                {submission.feedback && <p className="mt-1">{submission.feedback}</p>}
              </FeedbackAlert>
            )}
          </div>
        )}

        {isOpen ? (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
            <label className="block space-y-1 text-sm font-medium text-foreground">
              {submission ? 'Remplacer mon fichier (la note précédente sera réinitialisée)' : 'Fichier du devoir'}
              <input
                type="file"
                required
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="mt-1 block w-full rounded-lg border border-border bg-background p-2 text-sm"
              />
            </label>
            <p className="text-xs text-muted-foreground">PDF, PNG, JPEG, WebP ou TXT · 20 Mo maximum.</p>
            <Button type="submit" disabled={busy || !file}>
              <Upload className="h-4 w-4" />
              {busy ? 'Envoi…' : submission ? 'Remplacer la remise' : 'Remettre le devoir'}
            </Button>
          </form>
        ) : !submission ? (
          <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
            La date limite est dépassée; aucune remise ne peut être envoyée.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ClassAssignmentsPanel() {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();
  const assignmentsKey = queryKeys.privateData(user?.id ?? '', 'assignments');
  const assignmentsQuery = useQuery({
    queryKey: assignmentsKey,
    queryFn: async () => (await http.listAssignments()).assignments,
    enabled: Boolean(user?.id),
  });

  const submitAssignment = async (id: string, file: File) => {
    try {
      await http.submitAssignment(id, file);
      await queryClient.invalidateQueries({ queryKey: assignmentsKey });
      notify('Votre devoir a été remis.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'La remise du devoir a échoué.', 'error');
      throw error;
    }
  };

  if (assignmentsQuery.isPending) return <LoadingState label="Chargement des devoirs…" compact />;
  if (assignmentsQuery.error && !assignmentsQuery.data) {
    return <ErrorState message="Impossible de charger les devoirs." onRetry={() => void assignmentsQuery.refetch()} />;
  }
  const assignments = assignmentsQuery.data ?? [];

  return (
    <section className="space-y-3">
      <h3 className="font-display text-lg font-semibold text-foreground">Devoirs à remettre</h3>
      {assignmentsQuery.error && <FeedbackAlert tone="error">Actualisation des devoirs impossible.</FeedbackAlert>}
      {assignments.length === 0 ? (
        <Card><CardContent className="text-sm text-muted-foreground">Aucun devoir pour votre classe.</CardContent></Card>
      ) : assignments.map((assignment) => (
        <AssignmentCard key={assignment.id} assignment={assignment} onSubmit={submitAssignment} />
      ))}
    </section>
  );
}