import { CalendarDays, Check, LoaderCircle, Mail } from 'lucide-react';
import type { EventProposal } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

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
  proposals,
  loading,
  publishingId,
  onPublish,
}: {
  proposals: EventProposal[];
  loading: boolean;
  publishingId: string | null;
  onPublish: (proposal: EventProposal) => void;
}) {
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="flex items-center gap-2 font-display font-semibold">
          <CalendarDays className="h-4 w-4 text-primary" />
          <span>Propositions d’événements ({proposals.length})</span>
        </CardTitle>
      </CardHeader>

      {loading ? (
        <CardContent className="py-6 text-sm text-muted-foreground">
          Chargement des propositions...
        </CardContent>
      ) : proposals.length === 0 ? (
        <CardContent className="py-6 text-sm text-muted-foreground">
          Aucune proposition reçue pour le moment.
        </CardContent>
      ) : (
        <div className="divide-y divide-border">
          {proposals.map((proposal) => (
            <article key={proposal.id} className="p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-semibold text-foreground">{proposal.titre}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {eventTypeLabels[proposal.type]} · {eventFormatLabels[proposal.format]}
                    {proposal.lieu ? ` · ${proposal.lieu}` : ''}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={proposal.createdAt}>
                  {new Date(proposal.createdAt).toLocaleDateString('fr-FR')}
                </time>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {proposal.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <span>
                  {proposal.nomComplet}
                  {proposal.organisation ? ` · ${proposal.organisation}` : ''}
                </span>
                {proposal.periodeSouhaitee && <span>Période souhaitée : {proposal.periodeSouhaitee}</span>}
                <a
                  href={`mailto:${encodeURIComponent(proposal.email)}`}
                  className="inline-flex items-center gap-1 font-semibold text-accent-foreground hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {proposal.email}
                </a>
              </div>

              {proposal.publishedPublicationId ? (
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                  Publié dans l’actualité
                </p>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={publishingId === proposal.id}
                  onClick={() => onPublish(proposal)}
                  className="mt-4"
                >
                  {publishingId === proposal.id ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CalendarDays className="h-3.5 w-3.5" />
                  )}
                  <span>Publier pour tous les élèves</span>
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
    </Card>
  );
}
