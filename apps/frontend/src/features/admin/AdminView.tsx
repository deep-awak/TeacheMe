import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, Check, CircleHelp, LoaderCircle, Mail, Megaphone, Play, Plus, Search, ShieldCheck, Trophy, UserX, Vote } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';
import { publicationImageOptions } from '../community/PublicationMedia';
import {
  CreateBeneficiarySchema,
  type AccountStatus,
  type AdminPublicationType,
  CreateAdminPublicationSchema,
  type EventProposal,
  type DemoOverview,
  type GlobalPublication,
  type PublicUser,
} from '../../shared/schemas';

const eventTypeLabels = {
  SALON_ETUDIANT: 'Salon étudiant',
  DECOUVERTE_METIERS: 'Découverte des métiers',
  ATELIER_ORIENTATION: 'Atelier ou orientation',
  AUTRE: 'Autre rencontre',
} as const;

const eventFormatLabels = {
  EN_LIGNE: 'En ligne',
  PRESENTIEL: 'En présentiel',
  HYBRIDE: 'Hybride',
} as const;

export function AdminView() {
  const { http, classes, refreshClasses, notify } = useApp();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventProposals, setEventProposals] = useState<EventProposal[]>([]);
  const [eventProposalsLoading, setEventProposalsLoading] = useState(true);
  const [publications, setPublications] = useState<GlobalPublication[]>([]);
  const [publicationsLoading, setPublicationsLoading] = useState(true);
  const [newClassName, setNewClassName] = useState('');
  const [newClassLevel, setNewClassLevel] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryUsername, setBeneficiaryUsername] = useState('');
  const [beneficiaryEmail, setBeneficiaryEmail] = useState('');
  const [beneficiaryClassId, setBeneficiaryClassId] = useState('');
  const [beneficiaryConsent, setBeneficiaryConsent] = useState(false);
  const [publicationType, setPublicationType] = useState<AdminPublicationType>('ANNONCE');
  const [publicationTitle, setPublicationTitle] = useState('');
  const [publicationContent, setPublicationContent] = useState('');
  const [publicationImageKey, setPublicationImageKey] = useState('');
  const [publicationVideoId, setPublicationVideoId] = useState('');
  const [quizOptions, setQuizOptions] = useState(['', '', '', '']);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [eventStartsAt, setEventStartsAt] = useState('');
  const [eventFormat, setEventFormat] = useState<'EN_LIGNE' | 'PRESENTIEL' | 'HYBRIDE'>('EN_LIGNE');
  const [eventLieu, setEventLieu] = useState('');
  const [publicationBusy, setPublicationBusy] = useState(false);
  const [publishingProposalId, setPublishingProposalId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userLimit, setUserLimit] = useState(50);
  const [demoOverview, setDemoOverview] = useState<DemoOverview | null>(null);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await http.listAdminUsers();
      setUsers(res.users);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);

  const loadEventProposals = useCallback(async () => {
    setEventProposalsLoading(true);
    try {
      const result = await http.listEventProposals();
      setEventProposals(result.proposals);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement des propositions.', 'error');
    } finally {
      setEventProposalsLoading(false);
    }
  }, [http, notify]);

  const loadPublications = useCallback(async () => {
    setPublicationsLoading(true);
    try {
      const result = await http.listAdminPublications();
      setPublications(result.publications);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement des publications.', 'error');
    } finally {
      setPublicationsLoading(false);
    }
  }, [http, notify]);

  const loadDemoOverview = useCallback(async () => {
    try {
      setDemoOverview(await http.getDemoOverview());
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Impossible de charger les commandes de démonstration.', 'error');
    }
  }, [http, notify]);

  useEffect(() => {
    void loadUsers();
    void loadEventProposals();
    void loadPublications();
    void loadDemoOverview();
  }, [loadDemoOverview, loadEventProposals, loadPublications, loadUsers]);

  const handleStatusChange = async (userId: string, statut: AccountStatus) => {
    try {
      await http.setUserStatus(userId, statut);
      notify(`Statut mis à jour : ${statut.replace('_', ' ')}`, 'success');
      await loadUsers();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Action refusée.', 'error');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await http.createClass(newClassName, newClassLevel);
      setNewClassName('');
      setNewClassLevel('');
      await refreshClasses();
      notify('Nouvelle classe créée.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    }
  };

  const handleCreateBeneficiary = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = CreateBeneficiarySchema.safeParse({
      nomComplet: beneficiaryName,
      identifiant: beneficiaryUsername,
      emailFoyer: beneficiaryEmail,
      classeId: beneficiaryClassId || classes[0]?.id || '',
      consentementMineur: beneficiaryConsent,
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.', 'error');
      return;
    }

    try {
      const result = await http.createBeneficiary(parsed.data);
      setBeneficiaryName('');
      setBeneficiaryUsername('');
      setBeneficiaryEmail('');
      setBeneficiaryConsent(false);
      await loadUsers();
      notify(result.message, 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    }
  };

  const handleCreatePublication = async (event: React.FormEvent) => {
    event.preventDefault();
    const options = quizOptions
      .map((option, index) => ({ option: option.trim(), index }))
      .filter((entry) => entry.option);
    const input = {
      type: publicationType,
      titre: publicationTitle,
      contenu: publicationContent,
      ...(publicationImageKey ? { imageKey: publicationImageKey } : {}),
      ...(publicationVideoId.trim() ? { videoId: publicationVideoId.trim() } : {}),
      ...(publicationType === 'QUIZ' || publicationType === 'CONCOURS'
        ? {
            quizOptions: options.map((entry) => entry.option),
            quizCorrectIndex: options.findIndex((entry) => entry.index === quizCorrectIndex),
          }
        : {}),
      ...(publicationType === 'EVENEMENT'
        ? {
            ...(eventStartsAt ? { eventStartsAt: new Date(eventStartsAt).toISOString() } : {}),
            eventFormat,
            ...(eventLieu.trim() ? { eventLieu: eventLieu.trim() } : {}),
          }
        : {}),
    };
    const parsed = CreateAdminPublicationSchema.safeParse(input);
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Veuillez vérifier la publication.', 'error');
      return;
    }

    setPublicationBusy(true);
    try {
      await http.createAdminPublication(parsed.data);
      setPublicationTitle('');
      setPublicationContent('');
      setPublicationImageKey('');
      setPublicationVideoId('');
      setQuizOptions(['', '', '', '']);
      setQuizCorrectIndex(0);
      setEventStartsAt('');
      setEventLieu('');
      await loadPublications();
      notify('La publication est visible dans les actualités des élèves.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Publication impossible.', 'error');
    } finally {
      setPublicationBusy(false);
    }
  };

  const handlePublishProposal = async (proposal: EventProposal) => {
    setPublishingProposalId(proposal.id);
    try {
      await http.publishEventProposal(proposal.id);
      await Promise.all([loadEventProposals(), loadPublications()]);
      notify('L’événement a été publié dans les actualités des élèves.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Publication de l’événement impossible.', 'error');
    } finally {
      setPublishingProposalId(null);
    }
  };

  const handleLaunchDemoSession = async (sessionId: string) => {
    setDemoBusy(`session-${sessionId}`);
    try {
      await http.launchDemoSession(sessionId);
      await loadDemoOverview();
      notify('Tirage exécuté : la salle est immédiatement en direct.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Impossible de lancer le tirage de démonstration.', 'error');
    } finally {
      setDemoBusy(null);
    }
  };

  const handleCloseDemoElection = async (electionId: string) => {
    setDemoBusy(`election-${electionId}`);
    try {
      const { election } = await http.closeDemoElection(electionId);
      await loadDemoOverview();
      notify(
        election.winnerName
          ? `Vote clôturé : ${election.winnerName} est élu(e).`
          : 'Vote clôturé à égalité.',
        election.winnerName ? 'success' : 'info',
      );
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Impossible de clôturer le vote.', 'error');
    } finally {
      setDemoBusy(null);
    }
  };

  const pendingUsers = users.filter((u) => u.statut === 'EN_ATTENTE' && u.emailVerified);
  const studentUsers = users.filter((u) => u.role !== 'SUPERADMIN');
  const matchingUsers = studentUsers.filter((u) => {
    const query = userSearch.trim().toLocaleLowerCase('fr');
    return !query || [u.nomComplet, u.identifiant, u.emailFoyer, u.classeNom ?? ''].some((value) =>
      value.toLocaleLowerCase('fr').includes(query),
    );
  });
  const visibleUsers = matchingUsers.slice(0, userLimit);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">Administration ONG</h2>
        <p className="text-sm text-[#525C6E]">
          Création des comptes bénéficiaires, suivi des comptes et gestion des classes.
        </p>
      </div>

      {demoOverview?.enabled && (
        <section className="space-y-5 rounded-2xl border border-[#F3CFC4] bg-[#FDF2EE] p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#1E2430]">Commandes de démonstration</h3>
              <p className="mt-1 max-w-3xl text-sm text-[#525C6E]">
                Raccourcis locaux pour le direct ONG. Les votes restent réels : faites voter les élèves, puis clôturez depuis ce panneau.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#A82E0E]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#C43914]" />
              Mode local activé
            </span>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-xl border border-white bg-white p-4">
              <div className="mb-3 flex items-center gap-2">
                <Play className="h-4 w-4 text-[#C43914]" />
                <h4 className="text-sm font-semibold text-[#1E2430]">Tirage et salle Live</h4>
              </div>
              <div className="space-y-2">
                {demoOverview.sessions
                  .filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0)
                  .slice(0, 5)
                  .map((session) => (
                    <div key={session.id} className="flex flex-col gap-2 rounded-lg bg-[#FAF9F7] p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#1E2430]">{session.theme}</p>
                        <p className="text-xs text-[#788296]">{session.classeNom} · {session.inscritsCount} inscrit(s) · {session.statut.replace('_', ' ')}</p>
                      </div>
                      <button
                        type="button"
                        disabled={demoBusy !== null || session.inscritsCount === 0 || session.statut === 'ANNULEE' || session.statut === 'TERMINEE'}
                        onClick={() => void handleLaunchDemoSession(session.id)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#C43914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {demoBusy === `session-${session.id}` ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                        Tirer et démarrer
                      </button>
                    </div>
                  ))}
                {demoOverview.sessions.filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0).length === 0 && (
                  <p className="text-sm text-[#788296]">Aucune session avec des inscrits. Faites d’abord inscrire les élèves.</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white bg-white p-4">
              <div className="mb-3 flex items-center gap-2">
                <Vote className="h-4 w-4 text-[#C43914]" />
                <h4 className="text-sm font-semibold text-[#1E2430]">Urnes virtuelles</h4>
              </div>
              <div className="space-y-2">
                {demoOverview.elections.filter((election) => election.status === 'OUVERTE').slice(0, 5).map((election) => (
                  <div key={election.id} className="flex flex-col gap-2 rounded-lg bg-[#FAF9F7] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1E2430]">{election.className} · Groupe {election.groupOrdinal}</p>
                      <p className="text-xs text-[#788296]">{election.memberCount} élèves · bulletin secret</p>
                    </div>
                    <button
                      type="button"
                      disabled={demoBusy !== null}
                      onClick={() => void handleCloseDemoElection(election.id)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#F3CFC4] px-3 py-2 text-xs font-semibold text-[#A82E0E] transition hover:bg-[#FDF2EE] disabled:opacity-50"
                    >
                      {demoBusy === `election-${election.id}` ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      Clôturer maintenant
                    </button>
                  </div>
                ))}
                {demoOverview.elections.every((election) => election.status !== 'OUVERTE') && (
                  <p className="text-sm text-[#788296]">Aucune urne ouverte à clôturer pour le moment.</p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
        <h3 className="font-display font-semibold text-base text-[#1E2430]">Créer un compte bénéficiaire</h3>
        <form onSubmit={handleCreateBeneficiary} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            value={beneficiaryName}
            onChange={(e) => setBeneficiaryName(e.target.value)}
            placeholder="Nom complet"
            className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <input
            required
            value={beneficiaryUsername}
            onChange={(e) => setBeneficiaryUsername(e.target.value)}
            placeholder="Identifiant unique"
            className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <input
            required
            type="email"
            value={beneficiaryEmail}
            onChange={(e) => setBeneficiaryEmail(e.target.value)}
            placeholder="Adresse email unique"
            className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <select
            required
            value={beneficiaryClassId || classes[0]?.id || ''}
            onChange={(e) => setBeneficiaryClassId(e.target.value)}
            className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          >
            {classes.map((c) => <option key={c.id} value={c.id}>{c.nom} ({c.niveau})</option>)}
          </select>
          <label className="sm:col-span-2 flex items-start gap-2 text-xs text-[#525C6E]">
            <input
              type="checkbox"
              checked={beneficiaryConsent}
              onChange={(e) => setBeneficiaryConsent(e.target.checked)}
              className="mt-0.5 accent-[#C43914]"
            />
            <span>Le consentement du bénéficiaire ou de son représentant légal a été recueilli.</span>
          </label>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Créer et envoyer l’email de vérification
          </button>
        </form>
      </section>

      <section className="space-y-5 rounded-2xl border border-[#E7E3DD] bg-white p-6">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1E2430]">Publier une actualité pour tous les élèves</h3>
          <p className="mt-1 text-sm text-[#525C6E]">Les annonces, leçons, quiz et événements apparaîtront dans le fil de chaque classe.</p>
        </div>
        <form onSubmit={(event) => void handleCreatePublication(event)} className="space-y-3">
          <select value={publicationType} onChange={(event) => setPublicationType(event.target.value as AdminPublicationType)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm sm:w-64">
            <option value="ANNONCE">Annonce</option>
            <option value="LECON">Leçon</option>
            <option value="QUIZ">Quiz à choix multiples</option>
            <option value="CONCOURS">Concours (première bonne réponse)</option>
            <option value="EVENEMENT">Événement</option>
          </select>
          <input required minLength={4} maxLength={120} value={publicationTitle} onChange={(event) => setPublicationTitle(event.target.value)} placeholder="Titre" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <textarea required minLength={10} maxLength={4000} rows={4} value={publicationContent} onChange={(event) => setPublicationContent(event.target.value)} placeholder={publicationType === 'QUIZ' || publicationType === 'CONCOURS' ? 'Question ou consigne…' : 'Contenu de la publication…'} className="w-full resize-y rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#525C6E]">
              Illustration (facultative)
              <select value={publicationImageKey} onChange={(event) => setPublicationImageKey(event.target.value)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
                <option value="">Aucune illustration</option>
                {publicationImageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-[#525C6E]">
              Vidéo YouTube (facultative)
              <input value={publicationVideoId} onChange={(event) => setPublicationVideoId(event.target.value)} maxLength={11} placeholder="Identifiant de 11 caractères" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
            </label>
          </div>
          {(publicationType === 'QUIZ' || publicationType === 'CONCOURS') && (
            <fieldset className="space-y-2 rounded-xl border border-[#E7E3DD] p-4">
              <legend className="px-1 text-sm font-semibold text-[#1E2430]">Réponses proposées — sélectionnez la bonne réponse</legend>
              {quizOptions.map((option, index) => (
                <label key={index} className="flex items-center gap-2">
                  <input type="radio" name="correctQuizOption" checked={quizCorrectIndex === index} onChange={() => setQuizCorrectIndex(index)} className="accent-[#C43914]" />
                  <input value={option} maxLength={160} onChange={(event) => setQuizOptions((previous) => previous.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} placeholder={`Réponse ${index + 1}`} className="min-w-0 flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
                </label>
              ))}
            </fieldset>
          )}
          {publicationType === 'EVENEMENT' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <input type="datetime-local" value={eventStartsAt} onChange={(event) => setEventStartsAt(event.target.value)} aria-label="Date et heure de l’événement" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
              <select value={eventFormat} onChange={(event) => setEventFormat(event.target.value as typeof eventFormat)} className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
                <option value="EN_LIGNE">En ligne</option>
                <option value="PRESENTIEL">En présentiel</option>
                <option value="HYBRIDE">Hybride</option>
              </select>
              <input value={eventLieu} onChange={(event) => setEventLieu(event.target.value)} maxLength={120} placeholder="Lieu ou lien d’information" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
            </div>
          )}
          <button type="submit" disabled={publicationBusy} className="inline-flex items-center gap-2 rounded-lg bg-[#C43914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:opacity-60">
            {publicationBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Publier pour tous les élèves
          </button>
        </form>

        <div className="border-t border-[#E7E3DD] pt-4">
          <h4 className="text-sm font-semibold text-[#1E2430]">Publications récentes</h4>
          {publicationsLoading ? <p className="mt-3 text-sm text-[#525C6E]">Chargement…</p> : publications.length === 0 ? <p className="mt-3 text-sm text-[#525C6E]">Aucune publication pour le moment.</p> : (
            <ul className="mt-3 divide-y divide-[#EEEAE5]">
              {publications.slice(0, 8).map((publication) => (
                <li key={publication.id} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 text-[#C43914]">{publication.type === 'QUIZ' ? <CircleHelp className="h-4 w-4" /> : publication.type === 'CONCOURS' ? <Trophy className="h-4 w-4" /> : publication.type === 'LECON' ? <BookOpen className="h-4 w-4" /> : publication.type === 'EVENEMENT' ? <CalendarDays className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1E2430]">{publication.titre}</p>
                    <p className="text-xs text-[#788296]">{publication.type} · {new Date(publication.createdAt).toLocaleString('fr-FR')}</p>
                  </div>
                  {(publication.type === 'QUIZ' || publication.type === 'CONCOURS') && <span className="text-xs text-[#525C6E]">{publication.quiz?.responseCount ?? 0} réponse(s)</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E7E3DD] bg-white">
        <div className="flex items-center gap-2 border-b border-[#E7E3DD] px-6 py-4">
          <CalendarDays className="h-4 w-4 text-[#C43914]" />
          <h3 className="font-display text-base font-semibold text-[#1E2430]">
            Propositions d’événements ({eventProposals.length})
          </h3>
        </div>
        {eventProposalsLoading ? (
          <div className="p-6 text-sm text-[#525C6E]">Chargement des propositions...</div>
        ) : eventProposals.length === 0 ? (
          <div className="p-6 text-sm text-[#525C6E]">Aucune proposition reçue pour le moment.</div>
        ) : (
          <div className="divide-y divide-[#E7E3DD]">
            {eventProposals.map((proposal) => (
              <article key={proposal.id} className="p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-[#1E2430]">{proposal.titre}</p>
                    <p className="mt-1 text-xs text-[#788296]">
                      {eventTypeLabels[proposal.type]} · {eventFormatLabels[proposal.format]}
                      {proposal.lieu ? ` · ${proposal.lieu}` : ''}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-[#788296]" dateTime={proposal.createdAt}>
                    {new Date(proposal.createdAt).toLocaleDateString('fr-FR')}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#525C6E]">{proposal.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#525C6E]">
                  <span>{proposal.nomComplet}{proposal.organisation ? ` · ${proposal.organisation}` : ''}</span>
                  {proposal.periodeSouhaitee && <span>Période souhaitée : {proposal.periodeSouhaitee}</span>}
                  <a href={`mailto:${encodeURIComponent(proposal.email)}`} className="inline-flex items-center gap-1 font-semibold text-[#A82E0E] hover:underline">
                    <Mail className="h-3.5 w-3.5" />
                    {proposal.email}
                  </a>
                </div>
                {proposal.publishedPublicationId ? (
                  <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    <Check className="h-3.5 w-3.5" />Publié dans l’actualité
                  </p>
                ) : (
                  <button type="button" disabled={publishingProposalId === proposal.id} onClick={() => void handlePublishProposal(proposal)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82E0E] disabled:opacity-60">
                    {publishingProposalId === proposal.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <CalendarDays className="h-3.5 w-3.5" />}
                    Publier pour tous les élèves
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Pending Validation Queue (RG-03) */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#C43914]" />
            <h3 className="font-display font-semibold text-base text-[#1E2430]">
              Comptes vérifiés en attente d’activation ({pendingUsers.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[#525C6E]">Chargement...</div>
        ) : pendingUsers.length === 0 ? (
          <div className="p-6 text-sm text-[#525C6E]">
            Aucun compte vérifié en attente d’activation pour le moment.
          </div>
        ) : (
          pendingUsers.map((u) => (
            <div
              key={u.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#1E2430]">
                  {u.nomComplet} · <span className="font-mono text-xs">{u.identifiant}</span>
                </p>
                <p className="text-xs text-[#525C6E]">
                  Email : {u.emailFoyer} · Classe : {u.classeNom ?? 'Non renseignée'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleStatusChange(u.id, 'VALIDE')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Valider le compte</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange(u.id, 'SUSPENDU')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-xs font-medium text-[#525C6E] whitespace-nowrap"
                >
                  <UserX className="h-3.5 w-3.5" />
                  <span>Refuser</span>
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* User accounts */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            Comptes étudiants ({studentUsers.length})
          </h3>
          <label className="relative block sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" />
            <input value={userSearch} onChange={(event) => { setUserSearch(event.target.value); setUserLimit(50); }} placeholder="Rechercher un compte…" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] py-2 pl-9 pr-3 text-sm" />
          </label>
        </div>
        {visibleUsers.map((m) => (
          <div key={m.id} className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <ProfileAvatar avatarId={m.avatarId} name={m.nomComplet} />
                <div>
                <span className="font-semibold text-[#1E2430]">{m.nomComplet}</span>
                <span className="text-[#525C6E]">
                  {' '}· <code className="font-mono">{m.identifiant}</code> · {m.classeNom ?? '—'} ·{' '}
                  {m.role === 'ETUDIANT_BENEFICIAIRE' ? 'Bénéficiaire' : 'Externe'}
                </span>
                <p className="mt-1 text-[#525C6E]">
                  {m.emailFoyer} · {m.emailVerified
                    ? 'Email vérifié'
                    : m.emailVerificationRequired === false
                      ? 'Email non vérifié (non requis)'
                      : 'Email à vérifier'}
                </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-medium ${
                    m.statut === 'VALIDE'
                      ? 'text-[#C43914]'
                      : m.statut === 'EN_ATTENTE'
                        ? 'text-[#C43914]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  {m.statut.replace('_', ' ')}
                </span>
                {m.statut === 'VALIDE' ? (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(m.id, 'SUSPENDU')}
                    className="text-[#525C6E] hover:text-[#B91C1C] underline"
                  >
                    Suspendre
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(m.id, 'VALIDE')}
                    className="text-[#C43914] hover:underline font-medium"
                  >
                    Activer
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {matchingUsers.length > visibleUsers.length && (
          <div className="p-4 text-center">
            <button type="button" onClick={() => setUserLimit((limit) => limit + 50)} className="rounded-full border border-[#E7E3DD] px-4 py-2 text-sm font-medium text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E]">
              Afficher 50 comptes supplémentaires ({matchingUsers.length - visibleUsers.length} restants)
            </button>
          </div>
        )}
      </section>

      {/* Class Management */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
        <h3 className="font-display font-semibold text-base text-[#1E2430]">
          Classes scolaires configurées ({classes.length})
        </h3>
        <div className="flex flex-wrap gap-3 text-xs text-[#525C6E]">
          {classes.map((c) => (
            <div key={c.id} className="px-3.5 py-2 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7]">
              <strong className="text-[#1E2430]">{c.nom}</strong> · {c.niveau}
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateClass} className="pt-3 border-t border-[#E7E3DD] flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="Nom de classe (ex: Seconde A)"
            className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={newClassLevel}
            onChange={(e) => setNewClassLevel(e.target.value)}
            placeholder="Niveau (ex: Lycée)"
            className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter la classe</span>
          </button>
        </form>
      </section>
    </div>
  );
}
