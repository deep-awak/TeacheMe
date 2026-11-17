import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, FolderLock, ShieldCheck, Video } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Course, LibraryResource, PublicUser, StudySession } from '../../shared/schemas';

export function DashboardView() {
  const { http, user, setActiveTab, openLiveRoom } = useApp();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [resourcesCount, setResourcesCount] = useState(0);
  const [pendingUsersCount, setPendingUsersCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [cRes, sRes, lRes] = await Promise.all([
          http.listCourses(),
          http.listSessions(),
          http.listLibrary(),
        ]);
        if (cancelled) return;
        setCourses(cRes.courses);
        setSessions(sRes.sessions);
        setResourcesCount(lRes.owned.length + lRes.sharedWithMe.length);

        if (user?.role === 'SUPERADMIN') {
          const uRes = await http.listAdminUsers();
          if (!cancelled) {
            setPendingUsersCount(uRes.users.filter((u: PublicUser) => u.statut === 'EN_ATTENTE').length);
          }
        }
      } catch {
        // Handled by empty fallback
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [http, user?.role]);

  if (!user) return null;

  const activeLive = sessions.find(
    (session) =>
      session.statut === 'EN_COURS' &&
      Date.now() >= Date.parse(session.dateHeure) &&
      Date.now() < Date.parse(session.dateFin) &&
      (user.role === 'SUPERADMIN' || session.animateurId === user.id || session.isSelectionne),
  );
  const openSessions = sessions.filter((s) => s.statut === 'OUVERTE');

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#C43914]">
            Espace d’apprentissage · {user.classeNom ?? 'Coordination ONG'}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E2430]">
            Bonjour, {user.nomComplet}
          </h2>
          <p className="text-sm text-[#525C6E]">
            Retrouvez vos cours, vos sessions d’entraide en direct et vos documents partagés.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Calendar className="h-4 w-4" />
          <span>Planifier une session</span>
        </button>
      </section>

      {/* Modular 3-column Metric Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className="text-left bg-white rounded-xl border border-[#E7E3DD] hover:border-[#C43914] p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-[#525C6E] text-xs font-medium mb-2">
            <span>Cours disponibles</span>
            <BookOpen className="h-4 w-4 text-[#A82E0E]" />
          </div>
          <p className="font-display font-bold text-3xl text-[#1E2430] tabular-nums">
            {loading ? '—' : courses.length}
          </p>
          <p className="text-xs text-[#525C6E] mt-1">
            {user.role === 'SUPERADMIN' ? 'Toutes classes confondues' : `Rattachés à ${user.classeNom ?? 'votre classe'}`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className="text-left bg-white rounded-xl border border-[#E7E3DD] hover:border-[#C43914] p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-[#525C6E] text-xs font-medium mb-2">
            <span>Ressources accessibles</span>
            <FolderLock className="h-4 w-4 text-[#C43914]" />
          </div>
          <p className="font-display font-bold text-3xl text-[#1E2430] tabular-nums">
            {loading ? '—' : resourcesCount}
          </p>
          <p className="text-xs text-[#525C6E] mt-1">
            Bibliothèque privée & partages amis
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(user.role === 'SUPERADMIN' ? 'admin' : 'sessions')}
          className="text-left bg-white rounded-xl border border-[#E7E3DD] hover:border-[#C43914] p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-[#525C6E] text-xs font-medium mb-2">
            <span>{user.role === 'SUPERADMIN' ? 'Comptes à valider' : 'Sessions ouvertes'}</span>
            {user.role === 'SUPERADMIN' ? (
              <ShieldCheck className="h-4 w-4 text-[#C43914]" />
            ) : (
              <Video className="h-4 w-4 text-[#C43914]" />
            )}
          </div>
          <p className="font-display font-bold text-3xl text-[#1E2430] tabular-nums">
            {loading ? '—' : user.role === 'SUPERADMIN' ? pendingUsersCount : openSessions.length}
          </p>
          <p className="text-xs text-[#525C6E] mt-1">
            {user.role === 'SUPERADMIN'
              ? 'Demandes d’étudiants bénéficiaires'
              : 'Inscriptions et tirages au sort'}
          </p>
        </button>
      </section>

      {/* Active Live Session Spotlight */}
      {activeLive && (
        <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#C43914]">
              <span>Session Live prête</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#525C6E]">{activeLive.matiere}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#525C6E]">{activeLive.classeNom}</span>
            </div>
            <h3 className="font-display font-semibold text-lg text-[#1E2430]">
              {activeLive.theme}
            </h3>
            <p className="text-sm text-[#525C6E]">
              Animée par <strong className="text-[#1E2430]">{activeLive.animateurNom}</strong> ·{' '}
              <span className="tabular-nums">{activeLive.selectionnesCount}/{activeLive.nbPlaces}</span> participants sélectionnés
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLiveRoom(activeLive)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Video className="h-4 w-4" />
            <span>Rejoindre la salle Live</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Upcoming Sessions & Class Courses Split */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#1E2430]">
              Prochaines sessions d’entraide
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('sessions')}
              className="text-xs font-medium text-[#C43914] hover:underline whitespace-nowrap"
            >
              Tout voir
            </button>
          </div>
          {sessions.length === 0 ? (
            <p className="text-sm text-[#525C6E]">Aucune session planifiée pour le moment.</p>
          ) : (
            <ul className="divide-y divide-[#E7E3DD]">
              {sessions.slice(0, 3).map((s) => (
                <li key={s.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#525C6E]">
                      {s.matiere} · {s.classeNom} · {s.statut.replace('_', ' ')}
                    </p>
                    <p className="text-sm font-medium text-[#1E2430] truncate mt-0.5">
                      {s.theme}
                    </p>
                    <p className="text-xs text-[#525C6E] mt-0.5">
                      Animateur : {s.animateurNom}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#525C6E] shrink-0">
                    {s.inscritsCount}/{s.nbPlaces}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#1E2430]">
              Cours de votre parcours
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className="text-xs font-medium text-[#C43914] hover:underline whitespace-nowrap"
            >
              Explorer
            </button>
          </div>
          {courses.length === 0 ? (
            <p className="text-sm text-[#525C6E]">Aucun cours publié dans votre classe pour l’instant.</p>
          ) : (
            <ul className="divide-y divide-[#E7E3DD]">
              {courses.slice(0, 3).map((c) => (
                <li key={c.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-[#A82E0E] font-medium">
                    {c.matiere} · {c.classeNom}
                  </p>
                  <p className="text-sm font-medium text-[#1E2430] mt-0.5">{c.titre}</p>
                  <p className="text-xs text-[#525C6E] line-clamp-1 mt-0.5">{c.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
