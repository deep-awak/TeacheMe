import type { FormEvent } from 'react';
import { Lock, Upload } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  Textarea,
} from '@/components/ui';

type Props = {
  period: string;
  school: string;
  average: string;
  repeating: boolean;
  subjects: string;
  appreciation: string;
  consent: boolean;
  profileConsent: boolean;
  submitting: boolean;
  onPeriodChange: (value: string) => void;
  onSchoolChange: (value: string) => void;
  onAverageChange: (value: string) => void;
  onRepeatingChange: (value: boolean) => void;
  onSubjectsChange: (value: string) => void;
  onAppreciationChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onProfileConsentChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function BulletinDepositForm(props: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2.5 font-display font-semibold">
          <Lock className="h-4 w-4 text-primary" />
          <span>Déposer un nouveau bulletin scolaire</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={props.onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Période scolaire" htmlFor="bulletin-period">
              <Input
                id="bulletin-period"
                required
                value={props.period}
                onChange={(event) => props.onPeriodChange(event.target.value)}
                placeholder="Ex: Trimestre 2 — 2026"
              />
            </FormField>
            <FormField label="Établissement" htmlFor="bulletin-school">
              <Input
                id="bulletin-school"
                required
                value={props.school}
                onChange={(event) => props.onSchoolChange(event.target.value)}
                placeholder="Ex: Lycée d’Ambatolampy"
              />
            </FormField>
            <FormField label="Moyenne générale (/20)" htmlFor="bulletin-average">
              <Input
                id="bulletin-average"
                type="number"
                step="0.1"
                min="0"
                max="20"
                required
                value={props.average}
                onChange={(event) => props.onAverageChange(event.target.value)}
                className="tabular-nums"
              />
            </FormField>
          </div>

          <FormField label="Notes par matière" htmlFor="bulletin-subjects">
            <Textarea
              id="bulletin-subjects"
              required
              rows={3}
              value={props.subjects}
              onChange={(event) => props.onSubjectsChange(event.target.value)}
              placeholder={'Mathématiques : 15/20\nPhysique-Chimie : 14/20\nFrançais : 13.5/20'}
            />
          </FormField>

          <FormField label="Appréciation générale (optionnel)" htmlFor="bulletin-appreciation">
            <Input
              id="bulletin-appreciation"
              value={props.appreciation}
              onChange={(event) => props.onAppreciationChange(event.target.value)}
              placeholder="Ex: Bon trimestre, élève impliqué"
            />
          </FormField>

          <div className="space-y-2.5 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-muted-foreground">
              <Checkbox
                checked={props.repeating}
                onCheckedChange={(checked) => props.onRepeatingChange(Boolean(checked))}
              />
              <span>Mentionner un redoublement sur cette période</span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <Checkbox
                checked={props.consent}
                onCheckedChange={(checked) => props.onConsentChange(Boolean(checked))}
                className="mt-0.5"
              />
              <span>
                Je consens au chiffrement AES-256-GCM de ce bulletin et à sa consultation exclusive par la responsable de l’ONG pour le suivi pédagogique.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <Checkbox
                checked={props.profileConsent}
                onCheckedChange={(checked) => props.onProfileConsentChange(Boolean(checked))}
                className="mt-0.5"
              />
              <span>
                J’autorise l’affichage de ma moyenne générale et de mes notes par matière dans mon propre profil. Le bulletin complet et l’appréciation restent réservés à la responsable de l’ONG.
              </span>
            </label>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={props.submitting}>
              <Upload className="h-4 w-4" />
              <span>{props.submitting ? 'Chiffrement en cours...' : 'Chiffrer et déposer'}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
