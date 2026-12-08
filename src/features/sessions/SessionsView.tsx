import React, { useEffect, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import type { SessionFeedback, StudySession } from '@/shared';
import { SessionCard } from '@/features/sessions/SessionCard';
import { SessionFilterTabs } from '@/features/sessions/SessionFilterTabs';
import { SessionFeedbackPanel } from '@/features/sessions/SessionFeedbackPanel';
import { SessionPlanForm } from '@/features/sessions/SessionPlanForm';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  EmptyState,
  ErrorState,
  FeedbackAlert,
  LoadMoreButton,
  PageHeader,
} from '@/components/ui';

type SessionFilter = 'ALL' | 'OPEN' | 'LIVE' | 'DONE';

export function SessionsView() {
  const { http, user, classes, notify } = useApp();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<SessionFilter>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [matiere, setMatiere] = useState('');
  const [theme, setTheme] = useState('');
  const [classeIds, setClasseIds] = useState<string[]>(() => (user?.classeId ? [user.classeId] : []));
  const [dateHeure, setDateHeure] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [nbPlaces, setNbPlaces] = useState(5);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedbackSession, setFeedbackSession] = useState<StudySession | null>(null);
  const [feedbackList, setFeedbackList] = useState<SessionFeedback[]>([]);
  const [fbNote, setFbNote] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const sessionStatus =
    filter === 'OPEN' ? 'OUVERTE' : filter === 'LIVE' ? 'LIVE' : filter === 'DONE' ? 'TERMINEE' : undefined;

  const sessionsQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'session-list-v2', sessionStatus ?? ''),
    queryFn: async ({ pageParam }) =>
      http.listSessions({
        ...(sessionStatus ? { statut: sessionStatus } : {}),
        cursor: pageParam,
        limit: 20,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.sessions.hasMore ? lastPage.sessions.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
    refetchInterval: 5_000,
  });

  const sessions = sessionsQuery.data?.pages.flatMap((page) => page.sessions.items) ?? [];
  const loading = sessionsQuery.isPending;
  const refreshSessions = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'session-list-v2') });
  const targetClassIds = classeIds.length > 0 ? classeIds : classes[0] ? [classes[0].id] : [];

  useEffect(() => {
    if (classeIds.length === 0) {
      const defaultClassId = user?.classeId ?? classes[0]?.id;
      if (defaultClassId) setClasseIds([defaultClassId]);
    }
  }, [classeIds.length, classes, user?.classeId]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (!dateHeure || !dateFin) {
        notify('Sélectionnez un créneau dans le calendrier.', 'error');
        return;
      }
      const input = {
        matiere,
        theme,
        classeIds: targetClassIds,
        dateHeure: new Date(dateHeure).toISOString(),
        dateFin: new Date(dateFin).toISOString(),
        nbPlaces,
      };
      let meetingError: string | null = null;
      if (editingSessionId) {
        await http.updateSession(editingSessionId, input);
      } else {
        const result = await http.createSession(input);
        meetingError = result.session.meetingError ?? null;
      }
      setMatiere('');
      setTheme('');
      setClasseIds(user?.classeId ? [user.classeId] : []);
      setDateHeure('');
      setDateFin('');
      setEditingSessionId(null);
      setShowForm(false);
      if (meetingError) {
        notify(`La session est enregistrée, mais Google Meet n’est pas disponible : ${meetingError}`, 'error');
      } else {
        notify(editingSessionId ? 'Créneau modifié avec succès.' : 'Session planifiée avec succès.', 'success');
      }
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (session: StudySession) => {
    const isAdmin = user?.role === 'SUPERADMIN';
    const status = isAdmin ? 'SUSPENDUE' : 'ANNULEE';
    const action = isAdmin ? 'Suspendre' : 'Annuler';
    if (!window.confirm(`${action} la session « ${session.theme} » ? Cette action restera dans l’historique.`)) return;
    try {
      await http.updateSessionStatus(session.id, status);
      notify(isAdmin ? 'Session suspendue.' : 'Session annulée.', 'success');
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Annulation impossible.', 'error');
    }
  };

  const handleRegister = async (sessionId: string) => {
    try {
      await http.registerSession(sessionId);
      notify('Inscription confirmée. Votre place est réservée.', 'success');
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Inscription impossible.', 'error');
    }
  };

  const openFeedbackPanel = async (session: StudySession) => {
    setFeedbackSession(session);
    try {
      setFeedbackList((await http.listFeedbacks(session.id)).feedbacks);
    } catch {
      setFeedbackList([]);
    }
  };

  const handleSubmitFeedback = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!feedbackSession) return;
    try {
      await http.submitFeedback(feedbackSession.id, { note: fbNote, commentaire: fbComment });
      setFbComment('');
      notify('Merci pour votre avis !', 'success');
      setFeedbackList((await http.listFeedbacks(feedbackSession.id)).feedbacks);
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Envoi impossible.', 'error');
    }
  };

  const handleInviteAll = async (sessionId: string) => {
    try {
      await http.inviteSession(sessionId, { inviteAllClass: true });
      notify('Invitations envoyées aux élèves des classes ciblées.', 'success');
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Invitation impossible.', 'error');
    }
  };

  const handleRespondInvitation = async (sessionId: string, response: 'ACCEPTEE' | 'REFUSEE') => {
    try {
      await http.respondSessionInvitation(sessionId, { response });
      notify(response === 'ACCEPTEE' ? 'Invitation acceptée.' : 'Invitation refusée.', 'success');
      await refreshSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Réponse impossible.', 'error');
    }
  };

  if (!user) return null;



  return (
    <div className={showForm ? 'flex h-full min-h-0 flex-col gap-4 overflow-hidden p-5' : 'h-full space-y-6 p-5'}>
      <div className={showForm ? 'shrink-0' : undefined}>
        <PageHeader
          title="Sessions d’entraide"
          description="Planifiez des sessions de groupe et rejoignez-les avec Google Meet."
          actions={
            <>

              {user?.role !== 'SUPERADMIN' && (
                <Button type="button" onClick={() => {
                  setShowForm((visible) => !visible);
                  setEditingSessionId(null);
                  setDateHeure('');
                  setDateFin('');
                }}>
                  <Plus className="h-4 w-4" />
                  <span>{showForm ? 'Fermer' : 'Animer une session'}</span>
                </Button>
              )}
            </>
          }
        />
      </div>

      <div className={showForm ? 'shrink-0' : undefined}>
        <SessionFilterTabs value={filter} onChange={setFilter} />
      </div>

      {showForm && (
        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-card">
          <SessionPlanForm
            classes={classes}
            targetClassIds={targetClassIds}
            subject={matiere}
            theme={theme}
            startAt={dateHeure}
            endAt={dateFin}
            places={nbPlaces}
            sessions={sessions}
            saving={saving}
            editingSessionId={editingSessionId}
            onSubjectChange={setMatiere}
            onThemeChange={setTheme}
            onClassIdsChange={setClasseIds}
            onStartAtChange={setDateHeure}
            onEndAtChange={setDateFin}
            onPlacesChange={setNbPlaces}
            onSubmit={handleCreate}
          />
        </div>
      )}

      {sessionsQuery.error && sessionsQuery.data && (
        <FeedbackAlert tone="error">
          Actualisation impossible : le service est temporairement indisponible.
        </FeedbackAlert>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-border bg-card" />
      ) : sessionsQuery.error && !sessionsQuery.data ? (
        <ErrorState
          message={sessionsQuery.error instanceof HttpApiError ? sessionsQuery.error.message : 'Erreur de chargement.'}
          onRetry={() => void sessionsQuery.refetch()}
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="Aucune session dans cette catégorie"
          message={user.role === 'SUPERADMIN'
            ? 'Aucune session à afficher pour cette catégorie.'
            : 'Proposez une nouvelle session pour aider vos camarades.'}
        />
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              user={user}
              onRegister={(id) => void handleRegister(id)}
              onOpenFeedback={(item) => void openFeedbackPanel(item)}
              onInviteAll={(id) => void handleInviteAll(id)}
              onRespondInvitation={(id, response) => void handleRespondInvitation(id, response)}
              onCancel={(session) => void handleCancel(session)}
            />
          ))}
        </div>
      )}

      <LoadMoreButton
        hasNextPage={sessionsQuery.hasNextPage}
        isFetching={sessionsQuery.isFetchingNextPage}
        onLoadMore={() => void sessionsQuery.fetchNextPage()}
        label="Charger plus de sessions"
      />

      {feedbackSession && (
        <SessionFeedbackPanel
          session={feedbackSession}
          user={user}
          feedbacks={feedbackList}
          note={fbNote}
          comment={fbComment}
          onNoteChange={setFbNote}
          onCommentChange={setFbComment}
          onClose={() => setFeedbackSession(null)}
          onSubmit={handleSubmitFeedback}
        />
      )}
    </div>
  );
}
