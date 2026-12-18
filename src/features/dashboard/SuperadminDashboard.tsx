import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FolderOpen,
  GraduationCap,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';
import type { PublicUser, StudySession } from '@/shared';
import {
  Button,
  Card,
  CardContent,
  FeedbackAlert,
  ProfileAvatar,
} from '@/components/ui';
import heroHibossStudentsImg from '@/assets/images/hero_hiboss_students_1797327542634.jpg';
import mobileMissionCelebrateImg from '@/assets/images/mobile_mission_celebrate_real_1797401873321.jpg';

type DashboardData = {
  totalStudents: number;
  activeStudents: number;
  pendingStudents: number;
  suspendedStudents: number;
  pendingStudentSamples: PublicUser[];
};

type CourseData = {
  total: number;
  public: number;
};

type SessionData = {
  total: number;
  openCount: number;
  open: StudySession[];
  live: number;
  closed: number;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(value);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function OverviewCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Users;
  tone: 'terracotta' | 'blue' | 'emerald' | 'amber';
  onClick?: () => void;
}) {
  const styles = {
    terracotta: {
      card: 'border-[#BAE6FD] bg-[#E0F2FE]/75 hover:border-[#0EA5E9]/60',
      icon: 'bg-[#0284C7] text-white',
    },
    blue: {
      card: 'border-[#D2E3FC] bg-[#EFF6FF] hover:border-[#2563EB]/45',
      icon: 'bg-[#2563EB] text-white',
    },
    emerald: {
      card: 'border-[#CBEFE0] bg-[#ECFDF5] hover:border-[#059669]/45',
      icon: 'bg-[#059669] text-white',
    },
    amber: {
      card: 'border-[#F6E2B3] bg-[#FEF6E6] hover:border-[#D97706]/45',
      icon: 'bg-[#D97706] text-white',
    },
  }[tone];

  const content = (
    <div
      className={`group flex h-full items-start justify-between gap-4 rounded-3xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${styles.card}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground/80">{label}</p>
        <p className="mt-2.5 font-display text-3xl font-bold tracking-tight tabular-nums text-foreground">
          {value}
        </p>
        <p className="mt-1.5 text-xs text-muted-foreground">{detail}</p>
      </div>
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-200 group-hover:scale-105 ${styles.icon}`}
      >
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );

  return onClick ? (
    <button type="button" className="block h-full w-full text-left" onClick={onClick}>
      {content}
    </button>
  ) : (
    content
  );
}

function StatusChart({
  active,
  pending,
  suspended,
}: {
  active: number;
  pending: number;
  suspended: number;
}) {
  const total = active + pending + suspended;
  const activePct = total ? (active / total) * 100 : 0;
  const pendingPct = total ? (pending / total) * 100 : 0;
  const suspendedPct = total ? (suspended / total) * 100 : 0;
  const ring = total
    ? `conic-gradient(#059669 0 ${activePct}%, #D97706 ${activePct}% ${activePct + pendingPct}%, #EA580C ${activePct + pendingPct}% ${activePct + pendingPct + suspendedPct}%, #E2ECF5 ${activePct + pendingPct + suspendedPct}% 100%)`
    : 'conic-gradient(#E2ECF5 0 100%)';

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[170px_1fr]">
      <div
        className="relative mx-auto flex h-40 w-40 items-center justify-center rounded-full"
        style={{ background: ring }}
      >
        <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-card">
          <span className="font-display text-3xl font-bold tabular-nums text-foreground">
            {formatNumber(total)}
          </span>
          <span className="text-xs text-muted-foreground">élèves</span>
        </div>
      </div>
      <div className="space-y-4">
        {[
          { label: 'Comptes actifs', value: active, color: 'bg-[#059669]' },
          { label: 'En attente', value: pending, color: 'bg-[#D97706]' },
          { label: 'Suspendus', value: suspended, color: 'bg-[#EA580C]' },
        ].map((item) => {
          const percent = total ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                  {item.label}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatNumber(item.value)}{' '}
                  <span className="text-xs font-normal text-muted-foreground">({percent}%)</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#F3ECE4]">
                <div className={`h-full rounded-full ${item.color}`} style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SessionsChart({
  open,
  live,
  closed,
  total,
}: {
  open: number;
  live: number;
  closed: number;
  total: number;
}) {
  const rows = [
    { label: 'À venir', value: open, color: 'bg-[#2563EB]' },
    { label: 'Live / inscriptions closes', value: live, color: 'bg-[#059669]' },
    { label: 'Terminées / annulées / suspendues', value: closed, color: 'bg-[#788296]' },
  ];
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="space-y-5">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="mb-2 flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatNumber(row.value)}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[#F3ECE4]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${row.color}`}
              style={{ width: `${Math.max(row.value ? 4 : 0, (row.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
      <p className="border-t border-border pt-3 text-xs text-muted-foreground">
        Total sur la plateforme : {formatNumber(total)} sessions.
      </p>
    </div>
  );
}

export function SuperadminDashboard() {
  const { http, user, classes, classesLoading, setActiveTab } = useApp();
  const userId = user?.id ?? '';

  const studentQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard-students'),
    queryFn: async (): Promise<DashboardData> => {
      const [all, pending, valid, suspended] = await Promise.all([
        http.listAdminUsers({ limit: 1 }),
        http.listAdminUsers({ statut: 'EN_ATTENTE', limit: 5 }),
        http.listAdminUsers({ statut: 'VALIDE', limit: 1 }),
        http.listAdminUsers({ statut: 'SUSPENDU', limit: 1 }),
      ]);
      const totalCount = all.users.totalCount ?? 0;
      const activeCount = valid.users.totalCount ?? 0;
      return {
        totalStudents: Math.max(0, totalCount - 1),
        activeStudents: Math.max(0, activeCount - 1),
        pendingStudents: pending.users.totalCount ?? 0,
        suspendedStudents: suspended.users.totalCount ?? 0,
        pendingStudentSamples: pending.users.items,
      };
    },
    enabled: Boolean(userId && user?.role === 'SUPERADMIN'),
    refetchInterval: 60_000,
  });

  const courseQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard-courses'),
    queryFn: async (): Promise<CourseData> => {
      const [all, publicCourses] = await Promise.all([
        http.listCourses({ limit: 1 }),
        http.listCourses({ visibility: 'PUBLIC', limit: 1 }),
      ]);
      return {
        total: all.courses.totalCount ?? 0,
        public: publicCourses.courses.totalCount ?? 0,
      };
    },
    enabled: Boolean(userId && user?.role === 'SUPERADMIN'),
    refetchInterval: 60_000,
  });

  const sessionQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard-sessions'),
    queryFn: async (): Promise<SessionData> => {
      const [all, open, live, closed] = await Promise.all([
        http.listSessions({ limit: 1 }),
        http.listSessions({ statut: 'OUVERTE', limit: 100 }),
        http.listSessions({ statut: 'LIVE', limit: 1 }),
        http.listSessions({ statut: 'TERMINEE', limit: 1 }),
      ]);
      return {
        total: all.sessions.totalCount ?? 0,
        openCount: open.sessions.totalCount ?? 0,
        open: open.sessions.items,
        live: live.sessions.totalCount ?? 0,
        closed: closed.sessions.totalCount ?? 0,
      };
    },
    enabled: Boolean(userId && user?.role === 'SUPERADMIN'),
    refetchInterval: 30_000,
  });

  const proposalsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard-proposals'),
    queryFn: async () => (await http.listEventProposals()).proposals,
    enabled: Boolean(userId && user?.role === 'SUPERADMIN'),
    refetchInterval: 60_000,
  });

  const moderationQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-dashboard-resource-moderation'),
    queryFn: async () => http.listLibrary({ scope: 'moderation', limit: 1 }),
    enabled: Boolean(userId && user?.role === 'SUPERADMIN'),
    refetchInterval: 60_000,
  });

  const openSessions = useMemo(
    () =>
      [...(sessionQuery.data?.open ?? [])]
        .filter((session) => Date.parse(session.dateHeure) > Date.now())
        .sort((left, right) => Date.parse(left.dateHeure) - Date.parse(right.dateHeure))
        .slice(0, 4),
    [sessionQuery.data?.open],
  );

  if (!user || user.role !== 'SUPERADMIN') return null;

  const pendingProposals =
    proposalsQuery.data?.filter((proposal) => !proposal.publishedPublicationId) ?? [];
  const loading = studentQuery.isPending || courseQuery.isPending || sessionQuery.isPending;
  const error =
    studentQuery.error ??
    courseQuery.error ??
    sessionQuery.error ??
    proposalsQuery.error ??
    moderationQuery.error;
  const students = studentQuery.data;
  const courses = courseQuery.data;
  const sessions = sessionQuery.data;

  return (
    <div className="space-y-8 pb-10">
      {error && (
        <FeedbackAlert tone="error">
          {error instanceof HttpApiError
            ? error.message
            : 'Certaines statistiques du tableau de bord sont indisponibles.'}
        </FeedbackAlert>
      )}

      {/* Open, playful light welcome hero with transparent Storyset illustration */}
      <section className="rounded-3xl border border-[#BAE6FD]/80 bg-gradient-to-r from-[#E0F2FE] via-[#F0F9FF] to-[#F7FBFF] px-6 py-7 sm:px-9 sm:py-9">
        <div className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0284C7]">
              <ShieldCheck className="h-4 w-4" />
              Espace de pilotage · Coordination Hiboss
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Bonjour, <span className="text-[#0284C7]">{user.nomComplet}</span> !
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Suivez l’activité de Hiboss, validez les demandes en attente et pilotez les cours et sessions en un coup d’œil.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="shadow-xs"
              >
                <Users className="h-4 w-4" />
                Comptes & classes
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab('sessions')}
                className="bg-white"
              >
                <CalendarDays className="h-4 w-4" />
                Gérer les sessions
              </Button>
            </div>
            <p className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#0369A1]">
              <GraduationCap className="h-4 w-4" />
              {classesLoading
                ? 'Chargement des classes…'
                : `${formatNumber(classes.length)} classes accompagnées`}
            </p>
          </div>

          <div className="flex items-center justify-center">
            <div className="aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl bg-[#F0F9FF] shadow-xs">
              <img
                src={heroHibossStudentsImg}
                alt="Étudiants et coordination collaborant sur la plateforme Hiboss"
                width={1200}
                height={750}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Indicateurs clés" className="grid gap-4 pt-1 sm:grid-cols-2 2xl:grid-cols-4">
        <OverviewCard
          label="Élèves inscrits"
          value={loading ? '—' : formatNumber(students?.totalStudents ?? 0)}
          detail={`${formatNumber(students?.activeStudents ?? 0)} comptes actifs`}
          icon={GraduationCap}
          tone="blue"
          onClick={() => setActiveTab('admin')}
        />
        <OverviewCard
          label="À valider"
          value={loading ? '—' : formatNumber(students?.pendingStudents ?? 0)}
          detail="Demandes en attente de traitement"
          icon={ShieldAlert}
          tone="terracotta"
          onClick={() => setActiveTab('admin')}
        />
        <OverviewCard
          label="Cours au catalogue"
          value={loading ? '—' : formatNumber(courses?.total ?? 0)}
          detail={`${formatNumber(courses?.public ?? 0)} publiés pour la plateforme`}
          icon={BookOpen}
          tone="emerald"
          onClick={() => setActiveTab('courses')}
        />
        <OverviewCard
          label="Sessions ouvertes"
          value={loading ? '—' : formatNumber(sessions?.openCount ?? 0)}
          detail={`${formatNumber(sessions?.live ?? 0)} live ou inscriptions closes`}
          icon={Video}
          tone="amber"
          onClick={() => setActiveTab('sessions')}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Card className="rounded-3xl">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Population
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                  Statut des comptes élèves
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Répartition actualisée automatiquement
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Gérer les comptes <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {studentQuery.isPending ? (
              <div className="h-40 animate-pulse rounded-2xl bg-muted/60" />
            ) : (
              <StatusChart
                active={students?.activeStudents ?? 0}
                pending={students?.pendingStudents ?? 0}
                suspended={students?.suspendedStudents ?? 0}
              />
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Activité
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                  Sessions d’entraide
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatNumber(sessions?.total ?? 0)} sessions au total
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0284C7]">
                <CalendarDays className="h-5 w-5" />
              </span>
            </div>
            {sessionQuery.isPending ? (
              <div className="h-40 animate-pulse rounded-2xl bg-muted/60" />
            ) : (
              <SessionsChart
                open={sessions?.openCount ?? 0}
                live={sessions?.live ?? 0}
                closed={sessions?.closed ?? 0}
                total={sessions?.total ?? 0}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <Card className="rounded-3xl">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  À surveiller
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                  Prochaines sessions
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('sessions')}
              >
                Toutes les sessions
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            {sessionQuery.isPending ? (
              <div className="h-36 animate-pulse rounded-2xl bg-muted/60" />
            ) : openSessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-5 py-9 text-center">
                <CalendarDays className="mx-auto h-7 w-7 text-muted-foreground/60" />
                <p className="mt-2 text-sm font-medium text-foreground">
                  Aucune session programmée
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Les nouvelles sessions apparaîtront ici.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {openSessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                        <Video className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {session.theme}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {session.matiere} · {session.classeNom} · {session.animateurNom}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 pl-12 sm:pl-0">
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatDate(session.dateHeure)}
                      </span>
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] tabular-nums">
                        {session.inscritsCount}/{session.nbPlaces}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card className="rounded-3xl">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    File de traitement
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                    Comptes en attente
                  </h2>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0284C7]">
                  <Clock3 className="h-4 w-4" />
                </span>
              </div>
              {studentQuery.isPending ? (
                <div className="mt-4 h-24 animate-pulse rounded-xl bg-muted/60" />
              ) : students?.pendingStudentSamples.length ? (
                <ul className="mt-4 space-y-3">
                  {students.pendingStudentSamples.slice(0, 3).map((pendingUser) => (
                    <li key={pendingUser.id} className="flex items-center gap-3">
                      <ProfileAvatar
                        avatarId={pendingUser.avatarId}
                        name={pendingUser.nomComplet}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {pendingUser.nomComplet}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pendingUser.classeNom ?? 'Classe non renseignée'}
                        </p>
                      </div>
                      {pendingUser.hasGoogleLinked && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-2xl bg-[#ECFDF5] px-3.5 py-3 text-sm font-medium text-[#065F46]">
                  Aucune demande de compte en attente.
                </p>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Ouvrir la gestion des comptes <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-[#BAE6FD] bg-gradient-to-br from-[#E0F2FE] to-[#F0F9FF]">
            <CardContent className="flex items-center gap-3.5 p-5">
              <img
                src={mobileMissionCelebrateImg}
                alt="Élèves célébrant les activités et projets sur Hiboss"
                width={120}
                height={90}
                referrerPolicy="no-referrer"
                className="h-16 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground">Propositions d’événements</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {proposalsQuery.isPending
                    ? 'Chargement des propositions…'
                    : pendingProposals.length
                      ? `${formatNumber(pendingProposals.length)} proposition(s) à examiner.`
                      : 'Aucune proposition à examiner pour le moment.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Aller à l’administration <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardContent className="flex items-start gap-3 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <FolderOpen className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground">Ressources à modérer</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {moderationQuery.isPending
                    ? 'Chargement de la file de modération…'
                    : `${formatNumber(moderationQuery.data?.resources.totalCount ?? 0)} ressource(s) en attente d’approbation.`}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Examiner les ressources <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <button type="button" onClick={() => setActiveTab('admin')} className="group text-left">
          <Card className="h-full rounded-3xl transition-all hover:-translate-y-0.5 hover:border-[#7DD3FC] hover:shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0284C7] text-white transition-transform group-hover:scale-105">
                <Users className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-bold text-foreground">
                  Créer un compte bénéficiaire
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Ajouter un élève accompagné
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </button>

        <button type="button" onClick={() => setActiveTab('courses')} className="group text-left">
          <Card className="h-full rounded-3xl transition-all hover:-translate-y-0.5 hover:border-[#CBEFE0] hover:shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#059669] text-white transition-transform group-hover:scale-105">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-bold text-foreground">
                  Gérer le catalogue
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Cours et classes de la plateforme
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </button>

        <button type="button" onClick={() => setActiveTab('admin')} className="group text-left">
          <Card className="h-full rounded-3xl transition-all hover:-translate-y-0.5 hover:border-[#F6E2B3] hover:shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D97706] text-white transition-transform group-hover:scale-105">
                <Megaphone className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-bold text-foreground">
                  Publier une actualité
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Informer les élèves sur Hiboss
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </CardContent>
          </Card>
        </button>
      </section>
    </div>
  );
}
