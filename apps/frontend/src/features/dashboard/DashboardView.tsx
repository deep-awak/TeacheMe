import { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { Course, LibraryResource, PublicUser, StudySession } from '@teachme/shared';
import { DashboardPanels } from '@/features/dashboard/DashboardPanels';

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
  const openSessions = sessions.filter((session) => session.statut === 'OUVERTE');

  return (
    <div className="space-y-8">
      <DashboardPanels
        user={user}
        courses={courses}
        sessions={sessions}
        resourcesCount={resourcesCount}
        pendingUsersCount={pendingUsersCount}
        loading={loading}
        activeLive={activeLive}
        openSessionsCount={openSessions.length}
        onSelectTab={setActiveTab}
        onOpenLive={openLiveRoom}
      />
    </div>
  );
}
