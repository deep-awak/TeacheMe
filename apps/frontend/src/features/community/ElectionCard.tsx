import { CheckCircle2, LoaderCircle, ShieldCheck, Vote } from 'lucide-react';
import type { CommunityElection } from '@teachme/shared';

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
  election, isMyGroup, selectedCandidateId, busy, now, onSelectCandidate, onVote,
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
    <article className="overflow-hidden rounded-2xl border border-[#F3CFC4] bg-white shadow-sm">
      <div className="flex items-start gap-3 bg-[#FDF2EE] px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#C43914]"><Vote className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">Élection du délégué · Groupe {election.groupOrdinal}</p>
          <h3 className="mt-1 font-display font-semibold text-[#1E2430]">{isOpen ? 'L’urne virtuelle est ouverte' : election.status === 'EGALITE' ? 'Le scrutin est terminé à égalité' : 'Résultat du scrutin'}</h3>
          <p className="mt-1 text-xs text-[#525C6E]">{isOpen ? `Vote secret · clôture dans ${getTimeRemaining(election.closesAt, now)}` : `Vote clôturé le ${new Date(election.closesAt).toLocaleString('fr-FR')}`}</p>
        </div>
        {isOpen && <span className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#A82E0E]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#C43914]" />En cours</span>}
      </div>
      <div className="space-y-3 p-5">
        <p className="text-sm leading-relaxed text-[#525C6E]">Le groupe a atteint 25 élèves. Chaque membre du groupe dispose d’un bulletin secret. Les choix individuels ne sont jamais affichés.</p>
        {isOpen && isMyGroup && !election.hasVoted ? (
          <>
            <fieldset disabled={busy} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-[#1E2430]">Choisissez une personne candidate</legend>
              {election.candidates.map((candidate) => (
                <label key={candidate.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${selectedCandidateId === candidate.id ? 'border-[#C43914] bg-[#FDF2EE]' : 'border-[#E7E3DD] hover:border-[#F3CFC4]'}`}>
                  <input type="radio" name={`election-${election.id}`} value={candidate.id} checked={selectedCandidateId === candidate.id} onChange={() => onSelectCandidate(candidate.id)} className="h-4 w-4 accent-[#C43914]" />
                  <span className="font-medium text-[#1E2430]">{candidate.nomComplet}</span>
                </label>
              ))}
            </fieldset>
            <button type="button" disabled={busy || !selectedCandidateId} onClick={() => onVote(election)} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Déposer mon bulletin secret
            </button>
          </>
        ) : isOpen && isMyGroup && election.hasVoted ? (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-[#F0FFF4] p-3 text-sm font-medium text-[#166534]"><CheckCircle2 className="h-5 w-5 shrink-0" />Votre bulletin est enregistré. Il reste secret jusqu’à la clôture.</p>
        ) : isOpen ? (
          <p className="rounded-xl bg-[#FAF9F7] p-3 text-sm text-[#525C6E]">Le vote est réservé aux membres du groupe {election.groupOrdinal}.</p>
        ) : election.status === 'EGALITE' ? (
          <p className="rounded-xl bg-[#FFF7ED] p-3 text-sm text-[#9A3412]">Aucun délégué n’a été nommé : le scrutin est terminé à égalité.</p>
        ) : election.winner ? (
          <div className="flex flex-col gap-3 rounded-xl bg-[#F0FFF4] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#166534]"><CheckCircle2 className="h-5 w-5 shrink-0" />Délégué élu : {election.winner.nomComplet}</p>
            <p className="text-xs text-[#166534]">{winnerVotes} voix · résultats publiés</p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
