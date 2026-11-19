import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Eye, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import type { SessionFeedback, StudySession } from '@teachme/shared';
import { LiveRoomView } from '@/features/live/LiveRoomView';
import { SessionCard } from '@/features/sessions/SessionCard';
import { SessionFilterTabs } from '@/features/sessions/SessionFilterTabs';
import { SessionFeedbackPanel } from '@/features/sessions/SessionFeedbackPanel';
import { SessionPlanForm } from '@/features/sessions/SessionPlanForm';
import { formatDateTimeLocal } from '@/features/sessions/sessionDates';
type SessionFilter = 'ALL' | 'OPEN' | 'LIVE' | 'DONE';
export function SessionsView() {
  const { http, user, classes, openLiveRoom, notify } = useApp();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<SessionFilter>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [matiere, setMatiere] = useState('');
  const [theme, setTheme] = useState('');
  const [classeIds, setClasseIds] = useState<string[]>(() => (user?.classeId ? [user.classeId] : []));
  const [dateHeure, setDateHeure] = useState(() => formatDateTimeLocal(new Date(Date.now() + 3600 * 1000)));
  const [dateFin, setDateFin] = useState(() => formatDateTimeLocal(new Date(Date.now() + 2 * 3600 * 1000)));
  const [nbPlaces, setNbPlaces] = useState(5);
  const [saving, setSaving] = useState(false);
  const [feedbackSession, setFeedbackSession] = useState<StudySession | null>(null);
  const [feedbackList, setFeedbackList] = useState<SessionFeedback[]>([]);
  const [fbNote, setFbNote] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const loadSessions = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const result = await http.listSessions();
      setSessions(result.sessions);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement.', 'error');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [http, notify]);
  useEffect(() => {
    void loadSessions(true);
    const interval = window.setInterval(() => void loadSessions(), 5_000);
    return () => window.clearInterval(interval);
  }, [loadSessions]);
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
      await http.createSession({
        matiere,
        theme,
        classeIds: targetClassIds,
        dateHeure: new Date(dateHeure).toISOString(),
        dateFin: new Date(dateFin).toISOString(),
        nbPlaces,
      });
      setMatiere('');
      setTheme('');
      setClasseIds(user?.classeId ? [user.classeId] : []);
      setShowForm(false);
      notify('Session planifiée avec succès.', 'success');
      await loadSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleRegister = async (sessionId: string) => {
    try {
      await http.registerSession(sessionId);
      notify('Inscription enregistrée pour le tirage au sort.', 'success');
      await loadSessions();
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
      await loadSessions();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Envoi impossible.', 'error');
    }
  };
  const filtered = sessions.filter((session) => {
    if (filter === 'OPEN') return session.statut === 'OUVERTE';
    if (filter === 'LIVE') return session.statut === 'TIRAGE_EFFECTUE' || session.statut === 'EN_COURS';
    if (filter === 'DONE') return session.statut === 'TERMINEE';
    return true;
  });
  if (!user) return null;
  const previewStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const previewSession: StudySession = {
    id: 'preview-live-room',
    animateurId: user.id,
    animateurNom: user.nomComplet,
    animateurIdentifiant: user.identifiant,
    classeId: user.classeId ?? classes[0]?.id ?? 'preview-class',
    classeIds: user.classeId ? [user.classeId] : classes[0] ? [classes[0].id] : [],
    classeNom: user.classeNom ?? classes[0]?.nom ?? 'Classe de démonstration',
    classeNoms: [user.classeNom ?? classes[0]?.nom ?? 'Démonstration'],
    matiere: 'Mathématiques',
    theme: 'Résoudre un problème ensemble',
    dateHeure: previewStart,
    dateFin: new Date(Date.parse(previewStart) + 60 * 60 * 1000).toISOString(),
    dureeMinutes: 60,
    nbPlaces: 5,
    statut: 'EN_COURS',
    inscritsIds: [],
    selectionnesIds: [],
    inscritsCount: 3,
    selectionnesCount: 3,
    isInscrit: false,
    isSelectionne: true,
    participantsVisible: true,
    createdAt: previewStart,
  };
  if (previewOpen) {
    return <LiveRoomView session={previewSession} previewMode onClose={() => setPreviewOpen(false)} />;
  }
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Sessions d’entraide Live</h2>
          <p className="text-sm text-[#525C6E]">Groupes de 5 à 10 places avec tirage au sort équitable et visio WebRTC.</p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button type="button" onClick={() => setPreviewOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-[#E7E3DD] bg-white px-4 py-2 text-sm font-medium text-[#1E2430] transition hover:border-[#C43914] hover:text-[#A82E0E]"><Eye className="h-4 w-4" />Aperçu de la salle</button>
          <button type="button" onClick={() => setShowForm((visible) => !visible)} className="inline-flex items-center gap-2 rounded-lg bg-[#C43914] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#A82E0E]"><Plus className="h-4 w-4" />{showForm ? 'Fermer' : 'Animer une session'}</button>
        </div>
      </header>
      <SessionFilterTabs value={filter} onChange={setFilter} />
      {showForm && (
        <SessionPlanForm
          classes={classes} targetClassIds={targetClassIds}
          subject={matiere} theme={theme} startAt={dateHeure} endAt={dateFin}
          places={nbPlaces} saving={saving} onSubjectChange={setMatiere}
          onThemeChange={setTheme} onClassIdsChange={setClasseIds}
          onStartAtChange={setDateHeure} onEndAtChange={setDateFin}
          onPlacesChange={setNbPlaces} onSubmit={handleCreate}
        />
      )}
      {loading ? (
        <div className="h-48 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
          <Calendar className="h-8 w-8 text-[#788296] mx-auto" />
          <p className="font-display font-semibold text-[#1E2430]">Aucune session dans cette catégorie</p>
          <p className="text-sm text-[#525C6E]">Proposez une nouvelle session pour aider vos camarades.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((session) => (
            <SessionCard key={session.id} session={session} user={user} onRegister={(id) => void handleRegister(id)} onEnterLive={openLiveRoom} onOpenFeedback={(item) => void openFeedbackPanel(item)} />
          ))}
        </div>
      )}
      {feedbackSession && (
        <SessionFeedbackPanel
          session={feedbackSession} user={user} feedbacks={feedbackList}
          note={fbNote} comment={fbComment} onNoteChange={setFbNote}
          onCommentChange={setFbComment} onClose={() => setFeedbackSession(null)}
          onSubmit={handleSubmitFeedback}
        />
      )}
    </div>
  );
}
