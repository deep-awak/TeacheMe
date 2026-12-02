import type { DecryptedBulletin } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, CardAction, CardContent, CardHeader, CardTitle, Separator } from '@/components/ui';

export function DecryptedBulletinPanel({
  bulletin,
  onClose,
}: {
  bulletin: DecryptedBulletin;
  onClose: () => void;
}) {
  return (
    <Card className="border-primary/40">
      <CardHeader>
        <p className="text-xs font-medium text-primary">
          Contenu déchiffré (AES-256-GCM) · Accès journalisé
        </p>
        <CardTitle className="font-display text-xl font-bold">
          {bulletin.etudiantNom} — {bulletin.periode}
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {bulletin.etablissement} · Classe : {bulletin.classeNom}
        </p>
        <CardAction>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Refermer
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <Separator />
        <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-3">
          <div>
            <span className="block text-xs text-muted-foreground">Moyenne générale</span>
            <strong className="font-display text-2xl tabular-nums text-foreground">
              {bulletin.moyenneGenerale.toFixed(2)} / 20
            </strong>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">Redoublement</span>
            <strong className="text-sm text-foreground">{bulletin.redoublement ? 'Oui' : 'Non'}</strong>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">Empreinte chiffrée</span>
            <code className="font-mono text-xs text-muted-foreground">{bulletin.fingerprint}</code>
          </div>
        </div>
        <Separator />
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">Détail des notes</p>
          <pre className="whitespace-pre-wrap rounded-xl border border-border bg-background p-4 font-sans text-sm text-foreground">
            {bulletin.matieresNotes}
          </pre>
        </div>
        {bulletin.appreciation && (
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Appréciation :</strong> {bulletin.appreciation}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
