import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MessageSquare, Plus, Shuffle, Star, UserPlus, Video } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { SessionFeedback, StudySession } from '../../shared/schemas';

export function SessionsView() {
  const { http, user, classes, openLiveRoom, notify } = useApp();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'LIVE' | 'DONE'>('ALL');
  const [showForm, setShowForm] = useState(false);

  // Create form
  const [matiere, setMatiere] = useState('');
  const [theme, setTheme] = useState('');
  const [classeId, setClasseId] = useState('');
  const [dateHeure, setDateHeure] = useState(() => new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16));
  const [nbPlaces, setNbPlaces] = useState(5);
  const [dureeMinutes, setDureeMinutes] = useState(60);
  const [saving, setSaving] = useState(false);

  // Feedback drawer/panel
  const [feedbackSession, setFeedbackSession] = useState<StudySession | null>(null);
  const [feedbackList, setFeedbackList] = useState<SessionFeedback[]>([]);
  const [fbNote, setFbNote] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await http.listSessions();
      setSessions(res.sessions);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const effectiveClassId = classeId || user?.classeId || classes[0]?.id || '';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await http.createSession({
        matiere,
        theme,
        classeId: effectiveClassId,
        dateHeure,
        nbPlaces,
        dureeMinutes,
      });
      setMatiere('');
      setTheme('');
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

  const handleDraw = async (sessionId: string) => {
    try {
      await http.drawSession(sessionId);
      notify('Tirage au sort effectué parmi les inscrits.', 'success');
      await loadSessions();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Tirage impossible.', 'error');
    }
  };

  const handleStatusChange = async (sessionId: string, statut: 'EN_COURS' | 'TERMINEE') => {
    try {
      await http.updateSessionStatus(sessionId, statut);
      notify(
        statut === 'EN_COURS' ? 'Session ouverte en direct.' : 'Session marquée comme terminée.',
        'success',
      );
      await loadSessions();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Mise à jour impossible.', 'error');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Sessions d’entraide Live</h2>
          <p className="text-sm text-[#525C6E]">
            Groupes de 5 à 10 places avec tirage au sort équitable et visio WebRTC.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>{showForm ? 'Fermer' : 'Animer une session'}</span>
        </button>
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
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Classe ciblée</label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClasseId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Date et heure</label>
              <input
                type="datetime-local"
                required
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
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Durée (min)</label>
              <input
                type="number"
                min={15}
                max={180}
                value={dureeMinutes}
                onChange={(e) => setDureeMinutes(Number(e.target.value))}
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
            const isRegistered = s.inscritsIds.includes(user.id);
            const isSelected = s.selectionnesIds.includes(user.id);
            const canJoinLive =
              (s.statut === 'TIRAGE_EFFECTUE' || s.statut === 'EN_COURS') &&
              (isHost || isAdmin || isSelected || isRegistered);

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
                      <span className="font-mono tabular-nums">{s.dateHeure.replace('T', ' à ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{s.dureeMinutes} min</span>
                    </div>
                    <h3 className="font-display font-semibold text-lg text-[#1E2430]">
                      {s.theme}
                    </h3>
                    <p className="text-sm text-[#525C6E]">
                      Animateur : <strong className="text-[#1E2430]">{s.animateurNom}</strong> ·{' '}
                      <span className="tabular-nums">
                        {s.inscritsIds.length} inscrit(s) pour {s.nbPlaces} places
                      </span>
                      {s.averageRating !== null && s.averageRating !== undefined && (
                        <>
                          {' '}
                          · Note : <strong className="tabular-nums text-[#D98218]">{s.averageRating}/5</strong> ({s.feedbackCount} avis)
                        </>
                      )}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {s.statut === 'OUVERTE' && !isHost && (
                      <button
                        type="button"
                        disabled={isRegistered}
                        onClick={() => void handleRegister(s.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                          isRegistered
                            ? 'bg-[#ECF7F2] text-[#1E7F5C] border border-[#A7DFC8]'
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

                    {s.statut === 'OUVERTE' && (isHost || isAdmin) && s.inscritsIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleDraw(s.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C43914] text-[#C43914] hover:bg-[#FDF2EE] text-xs font-medium whitespace-nowrap"
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                        <span>Lancer le tirage au sort</span>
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

                    {(s.statut === 'TIRAGE_EFFECTUE' || s.statut === 'EN_COURS') && (isHost || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(s.id, 'TERMINEE')}
                        className="px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#F3F1ED] text-xs font-medium text-[#1E2430] whitespace-nowrap"
                      >
                        Clôturer la session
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
                {s.inscritsDetails && s.inscritsDetails.length > 0 && (
                  <div className="pt-3 border-t border-[#E7E3DD] text-xs text-[#525C6E] flex flex-wrap gap-x-4 gap-y-1">
                    <span className="font-medium text-[#1E2430]">Participants :</span>
                    {s.inscritsDetails.map((p) => (
                      <span key={p.id} className={p.selectionne ? 'text-[#1E7F5C] font-medium' : ''}>
                        {p.nomComplet} ({p.identifiant}){p.selectionne ? ' · Retenu' : ''}
                      </span>
                    ))}
                  </div>
                )}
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
                        n <= fbNote ? 'text-[#D98218]' : 'text-[#D1CBC2]'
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
                      <span className="font-mono tabular-nums text-[#D98218] font-semibold">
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
