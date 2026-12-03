import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { Button, Textarea } from '@/components/ui';

export function SessionNotesPanel({ sessionId }: { sessionId: string }) {
  const { http, notify } = useApp();
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const query = useQuery({
    queryKey: ['session-notes', sessionId],
    queryFn: () => http.getSessionNotes(sessionId),
  });

  useEffect(() => {
    if (query.data) setNotes(query.data.notes);
  }, [query.data]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await http.saveSessionNotes(sessionId, notes);
      notify('Notes enregistrées.', 'success');
      await query.refetch();
      if (result.docsError) notify(result.docsError, 'error');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible d’enregistrer les notes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
      <Textarea
        rows={5}
        maxLength={10_000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Ajoutez vos notes pour cette session…"
        aria-label="Notes de session"
      />
      {query.data?.docsError && <p role="status" className="text-xs text-destructive">{query.data.docsError}</p>}
      {query.data?.googleDocUrl && (
        <a href={query.data.googleDocUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary underline">
          Ouvrir le document Google Docs
        </a>
      )}
      <Button type="button" size="sm" disabled={saving || query.isPending} onClick={() => void save()}>
        {saving ? 'Enregistrement…' : 'Enregistrer les notes'}
      </Button>
    </div>
  );
}
