import { ArrowRight, BookOpen, Calendar, FolderLock, ShieldCheck, Video } from 'lucide-react';
import type { Course, PublicUser, StudySession } from '@teachme/shared';
import type { NavTab } from '@/context/AppContext';
import { Button, Card, CardAction, CardContent, CardHeader, CardTitle, StatCard } from '@/components/ui';

type Props = {
  user: PublicUser;
  courses: Course[];
  coursesCount: number;
  sessions: StudySession[];
  resourcesCount: number;
  pendingUsersCount: number;
  loading: boolean;
  activeLive: StudySession | undefined;
  openSessionsCount: number;
  onSelectTab: (tab: NavTab) => void;
  onOpenLive: (session: StudySession) => void;
};

function DashboardMetrics({
  user,
  coursesCount,
  resourcesCount,
  pendingUsersCount,
  openSessionsCount,
  loading,
  onSelectTab,
}: Props) {
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Cours disponibles"
        value={loading ? '—' : coursesCount}
        icon={BookOpen}
        tone="brand"
        description={user.role === 'SUPERADMIN' ? 'Toutes classes confondues' : `Rattachés à ${user.classeNom ?? 'votre classe'}`}
        onClick={() => onSelectTab('courses')}
      />
      <StatCard
        label="Ressources accessibles"
        value={loading ? '—' : resourcesCount}
        icon={FolderLock}
        description="Bibliothèque privée & partages amis"
        onClick={() => onSelectTab('library')}
      />
      <StatCard
        label={user.role === 'SUPERADMIN' ? 'Comptes à valider' : 'Sessions ouvertes'}
        value={loading ? '—' : user.role === 'SUPERADMIN' ? pendingUsersCount : openSessionsCount}
        icon={user.role === 'SUPERADMIN' ? ShieldCheck : Video}
        description={user.role === 'SUPERADMIN' ? 'Demandes d’étudiants bénéficiaires' : 'Inscriptions et tirages au sort'}
        onClick={() => onSelectTab(user.role === 'SUPERADMIN' ? 'admin' : 'sessions')}
      />
    </section>
  );
}

function DashboardLists({ courses, sessions, onSelectTab }: Pick<Props, 'courses' | 'sessions' | 'onSelectTab'>) {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-display font-semibold">Prochaines sessions d’entraide</CardTitle>
          <CardAction>
            <Button type="button" variant="link" size="xs" onClick={() => onSelectTab('sessions')}>
              Tout voir
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune session planifiée pour le moment.</p>
          ) : (
            <ul className="divide-y divide-border">
              {sessions.slice(0, 3).map((session) => (
                <li key={session.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {session.matiere} · {session.classeNom} · {session.statut.replace('_', ' ')}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-medium text-foreground">{session.theme}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Animateur : {session.animateurNom}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {session.inscritsCount}/{session.nbPlaces}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display font-semibold">Cours de votre parcours</CardTitle>
          <CardAction>
            <Button type="button" variant="link" size="xs" onClick={() => onSelectTab('courses')}>
              Explorer
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun cours publié dans votre classe pour l’instant.</p>
          ) : (
            <ul className="divide-y divide-border">
              {courses.slice(0, 3).map((course) => (
                <li key={course.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-xs font-medium text-accent-foreground">
                    {course.matiere} · {course.classeNom}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">{course.titre}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{course.description}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export function DashboardPanels(props: Props) {
  const { user, activeLive, onSelectTab, onOpenLive } = props;
  return (
    <>
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">
            Espace d’apprentissage · {user.classeNom ?? 'Coordination ONG'}
          </p>
          <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            Bonjour, {user.nomComplet}
          </h2>
          <p className="text-sm text-muted-foreground">
            Retrouvez vos cours, vos sessions d’entraide en direct et vos documents partagés.
          </p>
        </div>
        <Button type="button" onClick={() => onSelectTab('sessions')} className="self-start sm:self-auto">
          <Calendar className="h-4 w-4" />
          <span>Planifier une session</span>
        </Button>
      </section>

      <DashboardMetrics {...props} />

      {activeLive && (
        <Card>
          <CardContent className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <span>Session Google Meet prête</span>
                <span aria-hidden="true">·</span>
                <span className="text-muted-foreground">{activeLive.matiere}</span>
                <span aria-hidden="true">·</span>
                <span className="text-muted-foreground">{activeLive.classeNom}</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">{activeLive.theme}</h3>
              <p className="text-sm text-muted-foreground">
                Animée par <strong className="text-foreground">{activeLive.animateurNom}</strong> ·{' '}
                <span className="tabular-nums">
                  {activeLive.selectionnesCount}/{activeLive.nbPlaces}
                </span>{' '}
                participants sélectionnés
              </p>
            </div>
            <Button
              type="button"
              size="lg"
              onClick={() => onOpenLive(activeLive)}
              className="self-start md:self-auto"
            >
              <Video className="h-4 w-4" />
              <span>Ouvrir Google Meet</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      <DashboardLists {...props} />
    </>
  );
}
