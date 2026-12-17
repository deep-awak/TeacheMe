import { CheckCircle2, LoaderCircle, ShieldCheck, Vote } from 'lucide-react';
import type { CommunityElection } from '@/shared';
import { Button, Card, CardContent } from '@/components/ui';

function getTimeRemaining(closesAt: string, now: number): string {
  const totalSeconds = Math.ceil(Math.max(0, Date.parse(closesAt) - now) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours} h ${String(minutes).padStart(2, '0')} min`
    : `${minutes} min ${String(seconds).padStart(2, '0')} s`;
}

export function ElectionCard({
  election,
  isMyGroup,
  selectedCandidateId,
  busy,
  now,
  onSelectCandidate,
  onVote,
}: {
  election: CommunityElection;
  isMyGroup: boolean;
  selectedCandidateId: string;
  busy: boolean;
  now: number;
  onSelectCandidate: (candidateId: string) => void;
  onVote: (election: CommunityElection) => void;
}) {
  const isOpen = election.status === 'OUVERTE' && Date.parse(election.closesAt) > now;
  const winnerVotes = election.winner ? election.voteCounts?.[election.winner.id] ?? 0 : 0;

  return (
    <Card className="gap-0 border-primary/25 py-0">
      <div className="flex items-start gap-3 bg-accent px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <Vote className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
            Élection du délégué · Groupe {election.groupOrdinal}
          </p>
          <h3 className="mt-1 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">
            {isOpen
              ? 'L’urne virtuelle est ouverte'
              : election.status === 'EGALITE'
                ? 'Le scrutin est terminé à égalité'
                : 'Résultat du scrutin'}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {isOpen
              ? `Vote secret · clôture dans ${getTimeRemaining(election.closesAt, now)}`
              : `Vote clôturé le ${new Date(election.closesAt).toLocaleString('fr-FR')}`}
          </p>
        </div>
        {isOpen && (
          <span className="mt-1 flex shrink-0 items-center gap-1.5 text-xs font-semibold text-accent-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            En cours
          </span>
        )}
      </div>

      <CardContent className="space-y-3 py-5">
        <p className="text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
          Le groupe a atteint 25 élèves. Chaque membre du groupe dispose d’un bulletin secret. Les choix individuels ne sont jamais affichés.
        </p>

        {isOpen && isMyGroup && !election.hasVoted ? (
          <>
            <fieldset disabled={busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-foreground">
                Choisissez une personne candidate
              </legend>
              {election.candidates.map((candidate) => (
                <label
                  key={candidate.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${selectedCandidateId === candidate.id
                    ? 'border-primary bg-accent'
                    : 'border-border hover:border-primary/40'
                    }`}
                >
                  <input
                    type="radio"
                    name={`election-${election.id}`}
                    value={candidate.id}
                    checked={selectedCandidateId === candidate.id}
                    onChange={() => onSelectCandidate(candidate.id)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="font-medium text-foreground">{candidate.nomComplet}</span>
                </label>
              ))}
            </fieldset>
            <Button type="button" className="min-h-12 rounded-xl px-6 py-3" disabled={busy || !selectedCandidateId} onClick={() => onVote(election)}>
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>Déposer mon bulletin secret</span>
            </Button>
          </>
        ) : isOpen && isMyGroup && election.hasVoted ? (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            Votre bulletin est enregistré. Il reste secret jusqu’à la clôture.
          </p>
        ) : isOpen ? (
          <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
            Le vote est réservé aux membres du groupe {election.groupOrdinal}.
          </p>
        ) : election.status === 'EGALITE' ? (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Aucun délégué n’a été nommé : le scrutin est terminé à égalité.
          </p>
        ) : election.winner ? (
          <div className="flex flex-col gap-3 rounded-xl bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              Délégué élu : {election.winner.nomComplet}
            </p>
            <p className="text-xs text-emerald-800">{winnerVotes} voix · résultats publiés</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
