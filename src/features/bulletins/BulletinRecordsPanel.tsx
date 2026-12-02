import { Eye, Lock, ShieldAlert } from 'lucide-react';
import type { BulletinAuditEntry, BulletinSummary } from '../../../../api_teachme/packages/shared/src';
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/components/ui';

export function BulletinRecordsPanel({
  summaries,
  audits,
  loading,
  isSuperadmin,
  onDecrypt,
}: {
  summaries: BulletinSummary[];
  audits: BulletinAuditEntry[];
  loading: boolean;
  isSuperadmin: boolean;
  onDecrypt: (bulletinId: string) => void;
}) {
  return (
    <>
      <Card className="gap-0 pb-0">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display font-semibold">
            {isSuperadmin ? 'Bulletins reçus (chiffrés en base)' : 'Historique de vos dépôts'}
          </CardTitle>
          <CardAction>
            <span className="text-xs tabular-nums text-muted-foreground">
              {summaries.length} dossier(s)
            </span>
          </CardAction>
        </CardHeader>

        {loading ? (
          <CardContent className="py-6 text-sm text-muted-foreground">Chargement...</CardContent>
        ) : summaries.length === 0 ? (
          <CardContent className="py-6">
            <EmptyState
              title="Aucun bulletin déposé"
              message={
                isSuperadmin
                  ? 'Les bulletins chiffrés déposés par les bénéficiaires apparaîtront ici.'
                  : 'Déposez votre premier bulletin pour le transmettre de manière sécurisée.'
              }
            />
          </CardContent>
        ) : (
          <div className="divide-y divide-border">
            {summaries.map((bulletin) => (
              <div
                key={bulletin.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">
                    {bulletin.etudiantNom} ({bulletin.etudiantIdentifiant}) · {bulletin.classeNom}
                  </p>
                  <p className="font-display text-sm font-semibold text-foreground">
                    {bulletin.periode}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    Empreinte AES-256-GCM : {bulletin.fingerprint} · Déposé le{' '}
                    {new Date(bulletin.createdAt).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                {isSuperadmin ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onDecrypt(bulletin.id)}
                    className="self-start sm:self-auto"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Déchiffrer (Superadmin)</span>
                  </Button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Chiffré · Lecture réservée ONG</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {isSuperadmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="h-4 w-4 text-primary" />
              <span>Journal d’audit des consultations de bulletins</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audits.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Aucune consultation enregistrée durant cette session.
              </p>
            ) : (
              <ul className="divide-y divide-border text-xs">
                {audits.map((audit) => (
                  <li key={audit.id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-foreground">
                      Consultation par <strong className="font-mono">{audit.superadminIdentifiant}</strong> ·{' '}
                      {audit.etudiantNom} ({audit.periode})
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {new Date(audit.accessedAt).toLocaleString('fr-FR')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
