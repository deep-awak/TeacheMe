import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { DashboardPanels } from '@/features/dashboard/DashboardPanels';
import { FeedbackAlert } from '@/components/ui';
import { queryKeys } from '@/lib/queryKeys';

export function DashboardView() {
  const { http, user, setActiveTab, notify } = useApp();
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
  const studentDashboardQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'dashboard'),
    queryFn: () => http.getStudentDashboard(),
    enabled: Boolean(user?.id) && user?.role !== 'SUPERADMIN',
  });
  const adminDashboardQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard'),
    queryFn: () => http.getAdminDashboard(),
    enabled: user?.role === 'SUPERADMIN',
  });
  const attendanceQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'attendance'),
    queryFn: async () => {
      if (user?.role === 'SUPERADMIN') {
        const summary = await http.getAdminAttendance();
        return {
          attendancePercent: summary.attendancePercent,
          sessionsAttended: summary.presentCount,
          sessionsRecorded: summary.recordedAttendance,
        };
      }
      return http.getMyAttendance();
    },
    enabled: Boolean(user?.id),
  });
  const auditQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'audit-events'),
    queryFn: async () => (await http.listAuditEvents()).events,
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
    studentDashboardQuery, adminDashboardQuery, attendanceQuery,
    ...(user?.role === 'SUPERADMIN' ? [adminUsersQuery] : []),
    ...(user?.role === 'SUPERADMIN' ? [auditQuery] : []),
  ];
  const loading = queries.some((query) => query.isLoading);
  const dashboardError = queries.find((query) => query.error)?.error;
  const metricsLoading = studentDashboardQuery.isLoading || adminDashboardQuery.isLoading || attendanceQuery.isLoading;

  if (!user) return null;

  const activeLive = liveSessions.find(
    (session) =>
      session.statut === 'EN_COURS' &&
      Date.now() >= Date.parse(session.dateHeure) &&
      Date.now() < Date.parse(session.dateFin) &&
      (user.role === 'SUPERADMIN' || session.animateurId === user.id || session.isSelectionne),
  );
  const openSessionMeeting = (session: (typeof liveSessions)[number]) => {
    if (!session.meetUrl) {
      notify('Le lien Google Meet n’est pas encore disponible. Ouvrez la session pour réessayer.', 'info');
      return;
    }
    window.open(session.meetUrl, '_blank', 'noopener,noreferrer');
  };
  const openSessionsCount = openSessionsQuery.data?.totalCount ?? 0;

  return (
    <div className="space-y-8">
      {dashboardError && (
        <FeedbackAlert tone="error">
          {dashboardError instanceof HttpApiError ? dashboardError.message : 'Impossible de charger le tableau de bord.'}
        </FeedbackAlert>
      )}
      {user.role === 'SUPERADMIN' ? (
        <section aria-label="Indicateurs administrateur" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Élèves" value={adminDashboardQuery.data?.studentsCount} loading={metricsLoading} />
            <MetricCard label="Remises" value={adminDashboardQuery.data?.submissionsCount} loading={metricsLoading} />
            <MetricCard label="Moyenne des devoirs" value={formatPercent(adminDashboardQuery.data?.assignmentAveragePercent)} loading={metricsLoading} />
            <MetricCard label="Présence enregistrée" value={formatPercent(attendanceQuery.data?.attendancePercent)} loading={metricsLoading} />
            <MetricCard label="Ressources partagées" value={adminDashboardQuery.data?.resourcesCount} loading={metricsLoading} />
          </div>
          <details className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer font-medium">Journal d’audit récent</summary>
            <ul className="mt-3 divide-y">
              {(auditQuery.data ?? []).slice(0, 10).map((event, index) => (
                <li key={String(event.id ?? index)} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <span>{String(event.action ?? 'Action')} · {String(event.resourceType ?? '')}</span>
                  <time className="text-xs text-muted-foreground">{event.occurredAt ? new Date(String(event.occurredAt)).toLocaleString() : ''}</time>
                </li>
              ))}
            </ul>
            {auditQuery.data?.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucun événement enregistré.</p>}
          </details>
        </section>
      ) : (
        <section aria-label="Mes statistiques" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Progression des programmes" value={`${studentDashboardQuery.data?.progressionPercent ?? 0}%`} loading={metricsLoading} />
          <MetricCard label="Devoirs remis" value={`${studentDashboardQuery.data?.submittedAssignmentsCount ?? 0} / ${studentDashboardQuery.data?.assignmentsCount ?? 0}`} loading={metricsLoading} />
          <MetricCard label="Moyenne des devoirs" value={formatPercent(studentDashboardQuery.data?.assignmentAveragePercent)} loading={metricsLoading} />
          <MetricCard label="Résultats aux évaluations" value={formatPercent(studentDashboardQuery.data?.assessmentAveragePercent)} loading={metricsLoading} />
          <MetricCard label="Présence aux sessions" value={`${formatPercent(attendanceQuery.data?.attendancePercent)} · ${attendanceQuery.data && 'sessionsAttended' in attendanceQuery.data ? attendanceQuery.data.sessionsAttended : 0} présentes`} loading={metricsLoading} />
        </section>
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
        onOpenLive={openSessionMeeting}
      />
    </div>
  );
}

function formatPercent(value: number | null | undefined): string {
  return value == null ? '—' : `${Math.round(value)}%`;
}

function MetricCard({ label, value, loading }: { label: string; value: string | number | undefined; loading: boolean }) {
  return (
    <article className="rounded-xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{loading ? '…' : value ?? '—'}</p>
    </article>
  );
}
