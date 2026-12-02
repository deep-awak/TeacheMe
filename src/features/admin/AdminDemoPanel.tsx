import { Check, LoaderCircle, Play, Vote } from 'lucide-react';
import type { DemoOverview } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';

type Props = {
  overview: DemoOverview;
  busy: string | null;
  onLaunchSession: (id: string) => void;
  onCloseElection: (id: string) => void;
};

export function AdminDemoPanel({ overview, busy, onLaunchSession, onCloseElection }: Props) {
  return (
    <Card className="border-primary/25 bg-accent/60">
      <CardHeader>
        <CardTitle className="font-display font-semibold">Commandes de démonstration</CardTitle>
        <CardDescription>
          Raccourcis locaux pour le direct ONG. Les votes restent réels : faites voter les élèves, puis clôturez depuis ce panneau.
        </CardDescription>
        <CardAction>
          <span className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-accent-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Mode local activé
          </span>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-4 xl:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Play className="h-4 w-4 text-primary" />
              <span>Tirage et salle Live</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {overview.sessions
              .filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0)
              .slice(0, 5)
              .map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-2 rounded-xl bg-background/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{session.theme}</p>
                    <p className="text-xs text-muted-foreground">
                      {session.classeNom} · {session.inscritsCount} inscrit(s) · {session.statut.replace('_', ' ')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      busy !== null ||
                      session.inscritsCount === 0 ||
                      session.statut === 'ANNULEE' ||
                      session.statut === 'TERMINEE'
                    }
                    onClick={() => onLaunchSession(session.id)}
                  >
                    {busy === `session-${session.id}` ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>Tirer et démarrer</span>
                  </Button>
                </div>
              ))}
            {overview.sessions.filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0)
              .length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucune session avec des inscrits. Faites d’abord inscrire les élèves.
                </p>
              )}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Vote className="h-4 w-4 text-primary" />
              <span>Urnes virtuelles</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {overview.elections
              .filter((election) => election.status === 'OUVERTE')
              .slice(0, 5)
              .map((election) => (
                <div
                  key={election.id}
                  className="flex flex-col gap-2 rounded-xl bg-background/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {election.className} · Groupe {election.groupOrdinal}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {election.memberCount} élèves · bulletin secret
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => onCloseElection(election.id)}
                  >
                    {busy === `election-${election.id}` ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Clôturer maintenant</span>
                  </Button>
                </div>
              ))}
            {overview.elections.every((election) => election.status !== 'OUVERTE') && (
              <p className="text-sm text-muted-foreground">
                Aucune urne ouverte à clôturer pour le moment.
              </p>
            )}
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
}
