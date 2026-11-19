import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { DashboardPanels } from '@/features/dashboard/DashboardPanels';
import { queryKeys } from '@/lib/queryKeys';

export function DashboardView() {
  const { http, user, setActiveTab, openLiveRoom } = useApp();
  const userId = user?.id ?? '';
  const coursesQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'courses', ''),
    queryFn: async () => (await http.listCourses({ limit: 20 })).courses,
    enabled: Boolean(user?.id),
    meta: { persist: true },
  });
  const sessionsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'sessions'),
    queryFn: async () => (await http.listSessions({ limit: 20 })).sessions,
    enabled: Boolean(user?.id),
  });
  const liveSessionsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'sessions', 'LIVE'),
    queryFn: async () => (await http.listSessions({ statut: 'LIVE', limit: 100 })).sessions,
    enabled: Boolean(user?.id),
  });
  const openSessionsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'sessions', 'OUVERTE'),
    queryFn: async () => (await http.listSessions({ statut: 'OUVERTE', limit: 1 })).sessions,
    enabled: Boolean(user?.id),
  });
  const libraryQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'library'),
    queryFn: () => http.listLibrary({ limit: 1 }),
    enabled: Boolean(user?.id),
  });
  const adminUsersQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-users'),
    queryFn: async () => (await http.listAdminUsers({ statut: 'EN_ATTENTE', limit: 1 })).users,
    enabled: user?.role === 'SUPERADMIN',
  });
  const courses = coursesQuery.data?.items ?? [];
  const sessions = sessionsQuery.data?.items ?? [];
  const liveSessions = liveSessionsQuery.data?.items ?? [];
  const coursesCount = coursesQuery.data?.totalCount ?? 0;
  const resourcesCount = (libraryQuery.data?.counts.owned ?? 0)
    + (libraryQuery.data?.counts.sharedWithMe ?? 0);
  const pendingUsersCount = adminUsersQuery.data?.totalCount ?? 0;
  const queries = [
    coursesQuery, sessionsQuery, liveSessionsQuery, openSessionsQuery, libraryQuery,
    ...(user?.role === 'SUPERADMIN' ? [adminUsersQuery] : []),
  ];
  const loading = queries.some((query) => query.isPending);
  const dashboardError = queries.find((query) => query.error)?.error;

  if (!user) return null;

  const activeLive = liveSessions.find(
    (session) =>
      session.statut === 'EN_COURS' &&
      Date.now() >= Date.parse(session.dateHeure) &&
      Date.now() < Date.parse(session.dateFin) &&
      (user.role === 'SUPERADMIN' || session.animateurId === user.id || session.isSelectionne),
  );
  const openSessionsCount = openSessionsQuery.data?.totalCount ?? 0;

  return (
    <div className="space-y-8">
      {dashboardError && (
        <p role="alert" className="rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">
          {dashboardError instanceof HttpApiError ? dashboardError.message : 'Impossible de charger le tableau de bord.'}
        </p>
      )}
      <DashboardPanels
        user={user}
        courses={courses}
        coursesCount={coursesCount}
        sessions={sessions}
        resourcesCount={resourcesCount}
        pendingUsersCount={pendingUsersCount}
        loading={loading}
        activeLive={activeLive}
        openSessionsCount={openSessionsCount}
        onSelectTab={setActiveTab}
        onOpenLive={openLiveRoom}
      />
    </div>
  );
}
