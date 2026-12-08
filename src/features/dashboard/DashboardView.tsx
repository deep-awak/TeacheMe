import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { DashboardPanels } from '@/features/dashboard/DashboardPanels';
import { FeedbackAlert } from '@/components/ui';
import { queryKeys } from '@/lib/queryKeys';
import { SuperadminDashboard } from '@/features/dashboard/SuperadminDashboard';

export function DashboardView() {
  const { user } = useApp();

  if (user?.role === 'SUPERADMIN') {
    return <SuperadminDashboard />;
  }

  return <StudentDashboardView />;
}

function StudentDashboardView() {
  const { http, user, setActiveTab, openCourse } = useApp();
  const userId = user?.id ?? '';

  const insightsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'dashboard-insights'),
    queryFn: async () => (await http.getDashboardInsights()).insights,
    enabled: Boolean(user?.id),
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
  if (!user || user.role === 'SUPERADMIN') return null;

  const sessions = sessionsQuery.data?.items ?? [];
  const liveSessions = liveSessionsQuery.data?.items ?? [];
  const loading = insightsQuery.isPending;
  const dashboardError = [insightsQuery, sessionsQuery, liveSessionsQuery]
    .find((query) => query.error)?.error;

  const activeLive = liveSessions.find(
    (session) =>
      session.statut === 'EN_COURS' &&
      Date.now() >= Date.parse(session.dateHeure) &&
      Date.now() < Date.parse(session.dateFin) &&
      (user.role === 'SUPERADMIN' || session.animateurId === user.id || session.isInscrit),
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
        sessions={sessions}
        loading={loading}
        activeLive={activeLive}
        onSelectTab={setActiveTab}
        onOpenCourse={openCourse}
      />
    </div>
  );
}
