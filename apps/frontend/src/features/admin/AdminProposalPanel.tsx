import { CalendarDays, Check, LoaderCircle, Mail } from 'lucide-react';
import type { EventProposal } from '@teachme/shared';

const eventTypeLabels = {
  SALON_ETUDIANT: 'Salon étudiant',
  DECOUVERTE_METIERS: 'Découverte des métiers',
  ATELIER_ORIENTATION: 'Atelier ou orientation',
  AUTRE: 'Autre rencontre',
} as const;
const eventFormatLabels = {
  EN_LIGNE: 'En ligne',
  PRESENTIEL: 'En présentiel',
  HYBRIDE: 'Hybride',
} as const;

export function AdminProposalPanel({
  proposals, loading, publishingId, onPublish,
}: {
  proposals: EventProposal[];
  loading: boolean;
  publishingId: string | null;
  onPublish: (proposal: EventProposal) => void;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E7E3DD] bg-white">
      <div className="flex items-center gap-2 border-b border-[#E7E3DD] px-6 py-4">
        <CalendarDays className="h-4 w-4 text-[#C43914]" />
        <h3 className="font-display text-base font-semibold text-[#1E2430]">Propositions d’événements ({proposals.length})</h3>
      </div>
      {loading ? <div className="p-6 text-sm text-[#525C6E]">Chargement des propositions...</div>
        : proposals.length === 0 ? <div className="p-6 text-sm text-[#525C6E]">Aucune proposition reçue pour le moment.</div>
          : <div className="divide-y divide-[#E7E3DD]">
            {proposals.map((proposal) => (
              <article key={proposal.id} className="p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-[#1E2430]">{proposal.titre}</p>
                    <p className="mt-1 text-xs text-[#788296]">{eventTypeLabels[proposal.type]} · {eventFormatLabels[proposal.format]}{proposal.lieu ? ` · ${proposal.lieu}` : ''}</p>
                  </div>
                  <time className="shrink-0 text-xs text-[#788296]" dateTime={proposal.createdAt}>{new Date(proposal.createdAt).toLocaleDateString('fr-FR')}</time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#525C6E]">{proposal.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#525C6E]">
                  <span>{proposal.nomComplet}{proposal.organisation ? ` · ${proposal.organisation}` : ''}</span>
                  {proposal.periodeSouhaitee && <span>Période souhaitée : {proposal.periodeSouhaitee}</span>}
                  <a href={`mailto:${encodeURIComponent(proposal.email)}`} className="inline-flex items-center gap-1 font-semibold text-[#A82E0E] hover:underline"><Mail className="h-3.5 w-3.5" />{proposal.email}</a>
                </div>
                {proposal.publishedPublicationId ? (
                  <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Check className="h-3.5 w-3.5" />Publié dans l’actualité</p>
                ) : (
                  <button type="button" disabled={publishingId === proposal.id} onClick={() => onPublish(proposal)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82E0E] disabled:opacity-60">
                    {publishingId === proposal.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <CalendarDays className="h-3.5 w-3.5" />}Publier pour tous les élèves
                  </button>
                )}
              </article>
            ))}
          </div>}
    </section>
  );
}
