import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  FolderLock,
  GraduationCap,
  Play,
  Search,
  ShieldCheck,
  Target,
  Trophy,
  Video,
} from 'lucide-react';
import type {
  Course,
  DashboardInsights,
  LeaderboardLeague,
  PublicUser,
  StudySession,
} from '../../../../api_teachme/packages/shared/src';
import type { NavTab } from '@/context/AppContext';
import {
  Button,
  Card,
  CardContent,
  Input,
  ProfileAvatar,
  StatCard,
} from '@/components/ui';
import { publicAsset } from '@/lib/publicAsset';

type Props = {
  user: PublicUser;
  insights: DashboardInsights | undefined;
  coursesCount: number;
  sessions: StudySession[];
  resourcesCount: number;
  pendingUsersCount: number;
  loading: boolean;
  activeLive: StudySession | undefined;
  onSelectTab: (tab: NavTab) => void;
  onOpenCourse: (courseId: string, search?: string) => void;
};

const VALID_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const LEAGUE_LABELS: Record<LeaderboardLeague, string> = {
  BRONZE: 'Bronze',
  ARGENT: 'Argent',
  OR: 'Or',
  PLATINE: 'Platine',
  DIAMANT: 'Diamant',
};

function resolveCourseThumbnail(course: Course): { primary: string; fallback: string } {
  const haystack = `${course.matiere} ${course.illustration ?? ''}`.toLocaleLowerCase('fr');
  const fallback = /math|kajy|calcul|geometr|algebr|equations|fractions/.test(haystack)
    ? publicAsset('assets/images/courses/course-math.jpg')
    : /physique|chimie|svt|science|biolog|mouvement/.test(haystack)
      ? publicAsset('assets/images/courses/course-science.jpg')
      : publicAsset('assets/images/courses/course-languages.jpg');

  const videoId = course.videoId && VALID_VIDEO_ID.test(course.videoId) ? course.videoId : null;
  return {
    primary: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : fallback,
    fallback,
  };
}

function RecommendedThumbnail({
  course,
  isPriority,
  isCompleted,
}: {
  course: Course;
  isPriority: boolean;
  isCompleted: boolean;
}) {
  const { primary, fallback } = resolveCourseThumbnail(course);
  const [src, setSrc] = useState(primary);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#1E2430]">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => {
          if (src !== fallback) setSrc(fallback);
        }}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

      {isPriority && (
        <span className="absolute left-2.5 top-2.5 rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm">
          À renforcer
        </span>
      )}
      {!isPriority && isCompleted && (
        <span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
          Terminé
        </span>
      )}

      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-foreground shadow-sm transition-transform duration-200 group-hover:scale-105">
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        </span>
        <span className="rounded-md bg-black/65 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white">
          {course.videoDuration ?? 'Vidéo'}
        </span>
      </div>
    </div>
  );
}

export function DashboardPanels({
  user,
  insights,
  coursesCount,
  sessions,
  resourcesCount,
  pendingUsersCount,
  loading,
  activeLive,
  onSelectTab,
  onOpenCourse,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');

  const roleLabel =
    user.role === 'SUPERADMIN'
      ? 'Coordination ONG'
      : user.role === 'ETUDIANT_BENEFICIAIRE'
        ? 'Étudiant bénéficiaire'
        : 'Étudiant externe';

  const stats = insights?.stats ?? {
    totalXp: 0,
    weeklyXp: 0,
    league: 'BRONZE' as LeaderboardLeague,
    rank: null,
    totalPeers: 0,
    streakDays: 0,
    goalsCompleted: 0,
    inProgressCourses: 0,
    completedCourses: 0,
  };

  const weakSubjects = insights?.weakSubjects ?? [];
  const continueLearning = insights?.continueLearning ?? [];
  const recommendedCourses = useMemo(() => {
    const list = insights?.recommendedCourses ?? [];
    const q = searchQuery.trim().toLocaleLowerCase('fr');
    if (!q) return list;
    return list.filter((item) =>
      [item.course.titre, item.course.matiere, item.reason, item.course.classeNom ?? '']
        .some((field) => field.toLocaleLowerCase('fr').includes(q)),
    );
  }, [insights?.recommendedCourses, searchQuery]);

  const weeklyStreak = insights?.weeklyStreak ?? [];
  const maxWeeklyMinutes = Math.max(30, ...weeklyStreak.map((day) => day.minutes));
  const totalWeeklyMinutes = weeklyStreak.reduce((sum, day) => sum + day.minutes, 0);

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Tableau de bord · {user.classeNom ?? 'Coordination ONG'}
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Bonjour, {user.nomComplet}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (recommendedCourses[0]) {
                onOpenCourse(recommendedCourses[0].course.id, searchQuery.trim() || undefined);
              } else {
                onSelectTab('courses');
              }
            }}
            className="relative w-full sm:w-72"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Rechercher un cours, une matière..."
              className="h-10 bg-card pl-9 text-sm"
            />
          </form>
          <Button
            type="button"
            variant="outline"
            onClick={() => onSelectTab('leaderboard')}
            className="whitespace-nowrap shrink-0"
          >
            <Trophy className="h-4 w-4 text-primary" />
            <span>Classement</span>
          </Button>
          <Button
            type="button"
            onClick={() => onSelectTab('sessions')}
            className="whitespace-nowrap shrink-0"
          >
            <Calendar className="h-4 w-4" />
            <span>Sessions Google Meet</span>
          </Button>
        </div>
      </section>

      {activeLive && (
        <Card className="border-primary/30 bg-[#FDF2EE]">
          <CardContent className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-primary">
                Session en cours · {activeLive.matiere} · {activeLive.classeNom}
              </p>
              <h3 className="font-display text-base font-bold text-foreground">{activeLive.theme}</h3>
              <p className="text-xs text-muted-foreground">
                Animée par <strong className="text-foreground">{activeLive.animateurNom}</strong> ·{' '}
                <span className="tabular-nums">
                  {activeLive.inscritsCount}/{activeLive.nbPlaces}
                </span>{' '}
                participants
              </p>
            </div>
            {activeLive.meetUrl ? (
              <a
                href={activeLive.meetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Video className="h-4 w-4" />
                <span>Rejoindre Google Meet</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            ) : (
              <p role="status" className="max-w-sm text-sm text-destructive">
                {activeLive.meetingError ?? 'Google Meet n’est pas encore disponible pour cette session.'}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {user.role === 'SUPERADMIN' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Cours disponibles"
            value={loading ? '—' : coursesCount}
            icon={BookOpen}
            tone="brand"
            description="Toutes classes confondues"
            onClick={() => onSelectTab('courses')}
          />
          <StatCard
            label="Ressources accessibles"
            value={loading ? '—' : resourcesCount}
            icon={FolderLock}
            description="Bibliothèque privée & partages"
            onClick={() => onSelectTab('library')}
          />
          <StatCard
            label="Comptes à valider"
            value={loading ? '—' : pendingUsersCount}
            icon={ShieldCheck}
            description="Demandes d’étudiants bénéficiaires"
            onClick={() => onSelectTab('admin')}
          />
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0 space-y-8">
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-foreground">
                Continuer l’apprentissage
              </h3>
              <button
                type="button"
                onClick={() => onSelectTab('courses')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>Tout le catalogue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
                ))}
              </div>
            ) : continueLearning.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-start justify-between gap-3 py-6 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-display text-sm font-semibold text-foreground">
                      Aucun cours commencé pour l’instant
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ouvrez un cours de votre classe pour lancer votre progression et gagner vos premiers XP.
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => onSelectTab('courses')}>
                    Explorer les cours
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {continueLearning.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/35"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-display text-sm font-bold text-foreground">
                          {item.title}
                        </h4>
                        <p className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {item.subject} · {item.classeNom}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFEA]">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${Math.max(item.completedLessons > 0 ? 8 : 0, item.progressPercent)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-primary" />
                          <span>
                            {item.completedLessons}/{item.totalLessons} leçons
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{item.estimatedMinutesLeft} min restantes</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenCourse(item.courseId)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>Reprendre le cours</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground">
                  Cours recommandés pour vous
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {weakSubjects.length > 0 ? (
                    <>
                      Ciblés pour <strong className="text-foreground">{user.classeNom ?? 'votre parcours'}</strong> · Points à renforcer :{' '}
                      <span className="font-semibold text-primary">
                        {weakSubjects.map((w) => `${w.matiere} (${w.label})`).join(' · ')}
                      </span>
                    </>
                  ) : (
                    <>
                      Ciblés selon votre classe (<strong className="text-foreground">{user.classeNom ?? 'Toutes classes'}</strong>).
                      {user.role === 'ETUDIANT_BENEFICIAIRE' && (
                        <>
                          {' '}
                          <button
                            type="button"
                            onClick={() => onSelectTab('bulletins')}
                            className="font-semibold text-primary hover:underline"
                          >
                            Déposez votre bulletin
                          </button>{' '}
                          pour cibler vos matières faibles.
                        </>
                      )}
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('courses')}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>Explorer tout</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
                ))}
              </div>
            ) : recommendedCourses.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  {searchQuery
                    ? 'Aucun cours recommandé ne correspond à cette recherche.'
                    : 'Aucun cours recommandé disponible pour le moment.'}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {recommendedCourses.map((rec) => (
                  <button
                    key={rec.course.id}
                    type="button"
                    onClick={() => onOpenCourse(rec.course.id)}
                    className="group flex flex-col rounded-2xl border border-border bg-card p-3.5 text-left transition-all hover:border-primary/40 hover:shadow-sm"
                  >
                    <RecommendedThumbnail
                      course={rec.course}
                      isPriority={rec.priority === 'WEAK_POINT'}
                      isCompleted={rec.isCompleted}
                    />
                    <div className="mt-3 flex flex-1 flex-col justify-between gap-2 px-0.5">
                      <div>
                        <h4 className="line-clamp-2 font-display text-sm font-bold leading-snug text-foreground group-hover:text-primary">
                          {rec.course.titre}
                        </h4>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {rec.course.videoCredit ?? rec.course.auteurNom}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs tabular-nums">
                        <span
                          className={`truncate font-medium ${rec.priority === 'WEAK_POINT' ? 'text-primary' : 'text-muted-foreground'
                            }`}
                        >
                          {rec.reason}
                        </span>
                        <span className="shrink-0 font-semibold text-foreground">
                          {rec.course.matiere}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {sessions.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-foreground">
                  Prochaines sessions d’entraide
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectTab('sessions')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Tout voir
                </button>
              </div>
              <ul className="divide-y divide-border">
                {sessions.slice(0, 3).map((session) => (
                  <li key={session.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{session.theme}</p>
                      <p className="text-xs text-muted-foreground">
                        {session.matiere} · {session.classeNom} · Animateur : {session.animateurNom}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                      {session.inscritsCount}/{session.nbPlaces}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-3.5">
                <ProfileAvatar avatarId={user.avatarId} name={user.nomComplet} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-foreground">
                    {user.nomComplet}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.classeNom ? `${user.classeNom} · ` : ''}
                    {roleLabel}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary tabular-nums">
                    <Award className="h-3.5 w-3.5" />
                    <span>
                      {stats.totalXp} XP · Ligue {LEAGUE_LABELS[stats.league]}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-background px-2.5 py-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Flame className="h-4 w-4" />
                    <span className="font-display text-base font-bold tabular-nums text-foreground">
                      {stats.streakDays}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Jours série</p>
                </div>

                <div className="rounded-xl bg-background px-2.5 py-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Target className="h-4 w-4" />
                    <span className="font-display text-base font-bold tabular-nums text-foreground">
                      {stats.goalsCompleted}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Leçons</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTab('leaderboard')}
                  className="rounded-xl bg-background px-2.5 py-2.5 text-center transition-colors hover:bg-accent"
                >
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Trophy className="h-4 w-4" />
                    <span className="font-display text-base font-bold tabular-nums text-foreground">
                      {stats.rank ? `#${stats.rank}` : '—'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Classement</p>
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3.5 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-foreground">
                  Série hebdomadaire
                </h3>
                <span className="text-xs font-medium text-muted-foreground">
                  {insights?.currentWeekLabel ?? 'Cette semaine'}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center">
                {weeklyStreak.map((day) => (
                  <div
                    key={day.isoDate}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 text-xs transition-colors tabular-nums ${day.active
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : day.isToday
                        ? 'border border-primary/50 bg-accent/60 text-foreground font-semibold'
                        : 'bg-background text-muted-foreground'
                      }`}
                  >
                    <span className="text-[10px] opacity-85">{day.dayShort}</span>
                    <span className="mt-0.5 text-xs font-bold">{day.dayNumber}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold tabular-nums text-foreground">
                    {stats.inProgressCourses} Cours
                  </p>
                  <p className="text-xs text-muted-foreground">En cours</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold tabular-nums text-foreground">
                    {stats.completedCourses} Cours
                  </p>
                  <p className="text-xs text-muted-foreground">Terminés</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-foreground">
                  Activité hebdomadaire
                </h3>
                <span className="text-xs font-semibold text-primary tabular-nums">
                  {totalWeeklyMinutes} min · {stats.weeklyXp} XP
                </span>
              </div>

              <div className="grid h-36 grid-cols-7 items-end gap-2 pt-4">
                {weeklyStreak.map((day) => {
                  const pct = day.minutes > 0 ? Math.max(18, Math.round((day.minutes / maxWeeklyMinutes) * 100)) : 10;
                  return (
                    <div key={day.isoDate} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                        {day.minutes > 0 ? `${day.minutes}m` : ''}
                      </span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all ${day.minutes > 0 ? 'bg-primary' : 'bg-[#EFEAE2]'
                            }`}
                          style={{ height: `${pct}%` }}
                          title={`${day.dayShort} : ${day.minutes} min (${day.xpEarned} XP)`}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-muted-foreground">{day.dayShort}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
