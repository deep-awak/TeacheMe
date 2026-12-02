import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { DashboardPanels } from '@/features/dashboard/DashboardPanels';
import { FeedbackAlert } from '@/components/ui';
import { queryKeys } from '@/lib/queryKeys';

export function DashboardView() {
  const { http, user, setActiveTab, openCourse, openLiveRoom } = useApp();
  const userId = user?.id ?? '';

  const insightsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'dashboard-insights'),
    queryFn: async () => (await http.getDashboardInsights()).insights,
    enabled: Boolean(user?.id),
  });
  const coursesQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'courses-count'),
    queryFn: async () => (await http.listCourses({ limit: 1 })).courses.totalCount,
    enabled: user?.role === 'SUPERADMIN',
  });
  const sessionsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'sessions'),
    queryFn: async () => (await http.listSessions({ limit: 10 })).sessions,
    enabled: Boolean(user?.id),
  });
  const liveSessionsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'sessions', 'LIVE'),
    queryFn: async () => (await http.listSessions({ statut: 'LIVE', limit: 50 })).sessions,
    enabled: Boolean(user?.id),
  });
  const libraryQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'library'),
    queryFn: () => http.listLibrary({ limit: 1 }),
    enabled: user?.role === 'SUPERADMIN',
  });
  const adminUsersQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-users'),
    queryFn: async () => (await http.listAdminUsers({ statut: 'EN_ATTENTE', limit: 1 })).users,
    enabled: user?.role === 'SUPERADMIN',
  });

  if (!user) return null;

  const sessions = sessionsQuery.data?.items ?? [];
  const liveSessions = liveSessionsQuery.data?.items ?? [];
  const coursesCount = coursesQuery.data ?? 0;
  const resourcesCount =
    (libraryQuery.data?.counts.owned ?? 0) + (libraryQuery.data?.counts.sharedWithMe ?? 0);
  const pendingUsersCount = adminUsersQuery.data?.totalCount ?? 0;

  const queries = [
    insightsQuery,
    sessionsQuery,
    liveSessionsQuery,
    ...(user.role === 'SUPERADMIN' ? [coursesQuery, libraryQuery, adminUsersQuery] : []),
  ];
  const loading = insightsQuery.isPending;
  const dashboardError = queries.find((query) => query.error)?.error;

  const activeLive = liveSessions.find(
    (session) =>
      session.statut === 'EN_COURS' &&
      Date.now() >= Date.parse(session.dateHeure) &&
      Date.now() < Date.parse(session.dateFin) &&
      (user.role === 'SUPERADMIN' || session.animateurId === user.id || session.isSelectionne),
  );

  return (
    <div className="space-y-6">
      {dashboardError && (
        <FeedbackAlert tone="error">
          {dashboardError instanceof HttpApiError
            ? dashboardError.message
            : 'Impossible de charger le tableau de bord.'}
        </FeedbackAlert>
      )}
      <DashboardPanels
        user={user}
        insights={insightsQuery.data}
        coursesCount={coursesCount}
        sessions={sessions}
        resourcesCount={resourcesCount}
        pendingUsersCount={pendingUsersCount}
        loading={loading}
        activeLive={activeLive}
        onSelectTab={setActiveTab}
        onOpenCourse={openCourse}
        onOpenLive={openLiveRoom}
      />
    </div>
  );
}
