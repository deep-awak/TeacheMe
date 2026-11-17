import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Eye, MessageSquare, Plus, Star, UserPlus, Video } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { SessionFeedback, StudySession } from '../../shared/schemas';
import { LiveRoomView } from '../live/LiveRoomView';

function formatDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function SessionsView() {
  const { http, user, classes, openLiveRoom, notify } = useApp();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'LIVE' | 'DONE'>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Create form
  const [matiere, setMatiere] = useState('');
  const [theme, setTheme] = useState('');
  const [classeIds, setClasseIds] = useState<string[]>(() => (user?.classeId ? [user.classeId] : []));
  const [dateHeure, setDateHeure] = useState(() => formatDateTimeLocal(new Date(Date.now() + 3600 * 1000)));
  const [dateFin, setDateFin] = useState(() => formatDateTimeLocal(new Date(Date.now() + 2 * 3600 * 1000)));
  const [nbPlaces, setNbPlaces] = useState(5);
  const [saving, setSaving] = useState(false);

  // Feedback drawer/panel
  const [feedbackSession, setFeedbackSession] = useState<StudySession | null>(null);
  const [feedbackList, setFeedbackList] = useState<SessionFeedback[]>([]);
  const [fbNote, setFbNote] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const loadSessions = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await http.listSessions();
      setSessions(res.sessions);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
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
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRegister = async (sessionId: string) => {
    try {
      await http.registerSession(sessionId);
      notify('Inscription enregistrée pour le tirage au sort.', 'success');
      await loadSessions();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Inscription impossible.', 'error');
    }
  };

  const openFeedbackPanel = async (session: StudySession) => {
    setFeedbackSession(session);
    try {
      const res = await http.listFeedbacks(session.id);
      setFeedbackList(res.feedbacks);
    } catch {
      setFeedbackList([]);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackSession) return;
    try {
      await http.submitFeedback(feedbackSession.id, { note: fbNote, commentaire: fbComment });
      setFbComment('');
      notify('Merci pour votre avis !', 'success');
      const res = await http.listFeedbacks(feedbackSession.id);
      setFeedbackList(res.feedbacks);
      await loadSessions();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Envoi impossible.', 'error');
    }
  };

  const filtered = sessions.filter((s) => {
    if (filter === 'OPEN') return s.statut === 'OUVERTE';
    if (filter === 'LIVE') return s.statut === 'TIRAGE_EFFECTUE' || s.statut === 'EN_COURS';
    if (filter === 'DONE') return s.statut === 'TERMINEE';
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Sessions d’entraide Live</h2>
          <p className="text-sm text-[#525C6E]">
            Groupes de 5 à 10 places avec tirage au sort équitable et visio WebRTC.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E7E3DD] bg-white px-4 py-2 text-sm font-medium text-[#1E2430] transition hover:border-[#C43914] hover:text-[#A82E0E]"
          >
            <Eye className="h-4 w-4" />
            Aperçu de la salle
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C43914] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#A82E0E]"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer' : 'Animer une session'}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F1ED] rounded-lg">
        {(
          [
            ['ALL', 'Toutes'],
            ['OPEN', 'Inscriptions ouvertes'],
            ['LIVE', 'Prêtes / En direct'],
            ['DONE', 'Terminées'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === id ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4"
        >
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            Planifier une nouvelle session d’entraide
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Matière</label>
              <input
                type="text"
                required
                value={matiere}
                onChange={(e) => setMatiere(e.target.value)}
                placeholder="Ex: Mathématiques"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#525C6E] mb-1">Classes ciblées</span>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] p-2 space-y-1">
                {classes.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 px-1 py-1 text-sm text-[#1E2430]">
                    <input
                      type="checkbox"
                      checked={targetClassIds.includes(c.id)}
                      onChange={() =>
                        setClasseIds((selected) => {
                          const current = selected.length > 0 ? selected : targetClassIds;
                          if (current.includes(c.id)) {
                            return current.length > 1 ? current.filter((id) => id !== c.id) : current;
                          }
                          return [...current, c.id];
                        })
                      }
                      className="accent-[#C43914]"
                    />
                    {c.nom}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Début de la session</label>
              <input
                type="datetime-local"
                required
                min={formatDateTimeLocal(new Date(Date.now() + 5 * 60_000))}
                value={dateHeure}
                onChange={(e) => setDateHeure(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">
                Places (5 à 10) : <strong className="tabular-nums">{nbPlaces}</strong>
              </label>
              <input
                type="range"
                min={5}
                max={10}
                value={nbPlaces}
                onChange={(e) => setNbPlaces(Number(e.target.value))}
                className="w-full accent-[#C43914] mt-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Thème de la séance</label>
              <input
                type="text"
                required
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Ex: Corrigé du sujet Bac 2025 — Fonctions exponentielles"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Fin de la session</label>
              <input
                type="datetime-local"
                required
                min={dateHeure ? formatDateTimeLocal(new Date(new Date(dateHeure).getTime() + 15 * 60_000)) : undefined}
                max={dateHeure ? formatDateTimeLocal(new Date(new Date(dateHeure).getTime() + 180 * 60_000)) : undefined}
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
            >
              {saving ? 'Publication...' : 'Ouvrir les inscriptions'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
          <Calendar className="h-8 w-8 text-[#788296] mx-auto" />
          <p className="font-display font-semibold text-[#1E2430]">Aucune session dans cette catégorie</p>
          <p className="text-sm text-[#525C6E]">
            Proposez une nouvelle session pour aider vos camarades.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => {
            const isHost = s.animateurId === user.id;
            const isAdmin = user.role === 'SUPERADMIN';
            const isRegistered = s.isInscrit;
            const isSelected = s.isSelectionne;
            const isTargeted = Boolean(user.classeId && s.classeIds.includes(user.classeId));
            const canJoinLive =
              s.statut === 'EN_COURS' &&
              Date.now() >= Date.parse(s.dateHeure) &&
              Date.now() < Date.parse(s.dateFin) &&
              (isHost || isAdmin || isSelected);

            return (
              <article
                key={s.id}
                className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#525C6E]">
                      <span className="font-semibold text-[#C43914]">{s.matiere}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.classeNom}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(s.dateHeure).toLocaleString('fr-FR')} – {new Date(s.dateFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{s.dureeMinutes} min</span>
                    </div>
                    <h3 className="font-display font-semibold text-lg text-[#1E2430]">
                      {s.theme}
                    </h3>
                    <p className="text-sm text-[#525C6E]">
                      Animateur : <strong className="text-[#1E2430]">{s.animateurNom}</strong> ·{' '}
                      <span className="tabular-nums">
                        {s.inscritsCount} inscrit(s) pour {s.nbPlaces} places
                      </span>
                      {s.averageRating !== null && s.averageRating !== undefined && (
                        <>
                          {' '}
                          · Note : <strong className="tabular-nums text-[#C43914]">{s.averageRating}/5</strong> ({s.feedbackCount} avis)
                        </>
                      )}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {s.statut === 'OUVERTE' && !isHost && !isAdmin && isTargeted && (
                      <button
                        type="button"
                        disabled={isRegistered}
                        onClick={() => void handleRegister(s.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                          isRegistered
                            ? 'bg-[#FDF2EE] text-[#C43914] border border-[#F3CFC4]'
                            : 'bg-[#C43914] hover:bg-[#A82E0E] text-white'
                        }`}
                      >
                        {isRegistered ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Inscrit</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>S’inscrire</span>
                          </>
                        )}
                      </button>
                    )}

                    {canJoinLive && (
                      <button
                        type="button"
                        onClick={() => openLiveRoom(s)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>Entrer en salle Live</span>
                      </button>
                    )}

                    {s.statut === 'TERMINEE' && (
                      <button
                        type="button"
                        onClick={() => void openFeedbackPanel(s)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:border-[#C43914] text-xs font-medium text-[#1E2430] whitespace-nowrap"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Avis & Note</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Participant list / Draw outcome */}
                <div className="pt-3 border-t border-[#E7E3DD] text-xs text-[#525C6E]">
                  {!isTargeted && !isHost && !isAdmin ? (
                    <span>Cette session est réservée aux classes ciblées.</span>
                  ) : s.participantsVisible ? (
                    s.inscritsDetails && s.inscritsDetails.length > 0 ? (
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span className="font-medium text-[#1E2430]">Participants :</span>
                        {s.inscritsDetails.map((p) => (
                          <span key={p.id} className={p.selectionne ? 'text-[#C43914] font-medium' : ''}>
                            {p.nomComplet} ({p.identifiant}){p.selectionne ? ' · Retenu' : ''}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span>Aucun participant inscrit.</span>
                    )
                  ) : (
                    <span>La liste des participants sera visible 5 minutes avant le début · {s.inscritsCount} inscrit(s).</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Feedback Panel */}
      {feedbackSession && (
        <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#525C6E]">Évaluation post-session (RG-13)</p>
              <h3 className="font-display font-semibold text-lg text-[#1E2430]">
                {feedbackSession.theme} — Animateur : {feedbackSession.animateurNom}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackSession(null)}
              className="text-xs text-[#525C6E] hover:text-[#1E2430]"
            >
              Fermer
            </button>
          </div>

          {feedbackSession.animateurId !== user.id && (
            <form onSubmit={handleSubmitFeedback} className="space-y-3 border-b border-[#E7E3DD] pb-5">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-[#1E2430]">Note :</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFbNote(n)}
                      className={`p-1.5 rounded-md ${
                        n <= fbNote ? 'text-[#C43914]' : 'text-[#D1CBC2]'
                      }`}
                      aria-label={`Donner ${n} sur 5`}
                    >
                      <Star className="h-5 w-5 fill-current" />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono tabular-nums text-[#525C6E]">{fbNote}/5</span>
              </div>
              <textarea
                required
                rows={2}
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Partagez ce qui vous a aidé pendant cette séance..."
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
              >
                Envoyer mon avis
              </button>
            </form>
          )}

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[#525C6E]">
              Avis des participants ({feedbackList.length})
            </h4>
            {feedbackList.length === 0 ? (
              <p className="text-sm text-[#525C6E]">Aucun avis pour le moment.</p>
            ) : (
              <ul className="divide-y divide-[#E7E3DD]">
                {feedbackList.map((fb) => (
                  <li key={fb.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs text-[#525C6E]">
                      <strong className="text-[#1E2430]">{fb.auteurNom}</strong>
                      <span className="font-mono tabular-nums text-[#C43914] font-semibold">
                        {fb.note}/5
                      </span>
                    </div>
                    <p className="text-sm text-[#1E2430] mt-1">{fb.commentaire}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
