import { Check, LoaderCircle, Play, Vote } from 'lucide-react';
import type { DemoOverview } from '@teachme/shared';

type Props = {
  overview: DemoOverview;
  busy: string | null;
  onLaunchSession: (id: string) => void;
  onCloseElection: (id: string) => void;
};

export function AdminDemoPanel({ overview, busy, onLaunchSession, onCloseElection }: Props) {
  return (
    <section className="space-y-5 rounded-2xl border border-[#F3CFC4] bg-[#FDF2EE] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1E2430]">Commandes de démonstration</h3>
          <p className="mt-1 max-w-3xl text-sm text-[#525C6E]">Raccourcis locaux pour le direct ONG. Les votes restent réels : faites voter les élèves, puis clôturez depuis ce panneau.</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#A82E0E]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#C43914]" />Mode local activé</span>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-white bg-white p-4">
          <div className="mb-3 flex items-center gap-2"><Play className="h-4 w-4 text-[#C43914]" /><h4 className="text-sm font-semibold text-[#1E2430]">Tirage et salle Live</h4></div>
          <div className="space-y-2">
            {overview.sessions.filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0).slice(0, 5).map((session) => (
              <div key={session.id} className="flex flex-col gap-2 rounded-lg bg-[#FAF9F7] p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#1E2430]">{session.theme}</p>
                  <p className="text-xs text-[#788296]">{session.classeNom} · {session.inscritsCount} inscrit(s) · {session.statut.replace('_', ' ')}</p>
                </div>
                <button type="button" disabled={busy !== null || session.inscritsCount === 0 || session.statut === 'ANNULEE' || session.statut === 'TERMINEE'} onClick={() => onLaunchSession(session.id)} className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#C43914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
                  {busy === `session-${session.id}` ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}Tirer et démarrer
                </button>
              </div>
            ))}
            {overview.sessions.filter((session) => session.id === 'demo-live-now' || session.inscritsCount > 0).length === 0 && <p className="text-sm text-[#788296]">Aucune session avec des inscrits. Faites d’abord inscrire les élèves.</p>}
          </div>
        </div>
        <div className="rounded-xl border border-white bg-white p-4">
          <div className="mb-3 flex items-center gap-2"><Vote className="h-4 w-4 text-[#C43914]" /><h4 className="text-sm font-semibold text-[#1E2430]">Urnes virtuelles</h4></div>
          <div className="space-y-2">
            {overview.elections.filter((election) => election.status === 'OUVERTE').slice(0, 5).map((election) => (
              <div key={election.id} className="flex flex-col gap-2 rounded-lg bg-[#FAF9F7] p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1E2430]">{election.className} · Groupe {election.groupOrdinal}</p>
                  <p className="text-xs text-[#788296]">{election.memberCount} élèves · bulletin secret</p>
                </div>
                <button type="button" disabled={busy !== null} onClick={() => onCloseElection(election.id)} className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#F3CFC4] px-3 py-2 text-xs font-semibold text-[#A82E0E] transition hover:bg-[#FDF2EE] disabled:opacity-50">
                  {busy === `election-${election.id}` ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Clôturer maintenant
                </button>
              </div>
            ))}
            {overview.elections.every((election) => election.status !== 'OUVERTE') && <p className="text-sm text-[#788296]">Aucune urne ouverte à clôturer pour le moment.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
