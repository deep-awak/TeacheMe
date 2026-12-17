import type { FormEvent } from 'react';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import type { CreateEventProposalInput, EventFormat, EventProposalType } from '@/shared';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  FeedbackAlert,
  FormField,
  Input,
  NativeSelect,
  Separator,
  Textarea,
} from '@/components/ui';

type Props = {
  form: CreateEventProposalInput;
  error: string | null;
  submitted: boolean;
  submitting: boolean;
  onUpdateField: <K extends keyof CreateEventProposalInput>(
    key: K,
    value: CreateEventProposalInput[K],
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const typeLabels: Record<EventProposalType, string> = {
  SALON_ETUDIANT: 'Salon étudiant',
  DECOUVERTE_METIERS: 'Découverte des métiers',
  ATELIER_ORIENTATION: 'Atelier ou orientation',
  AUTRE: 'Autre rencontre',
};

const formatLabels: Record<EventFormat, string> = {
  EN_LIGNE: 'En ligne',
  PRESENTIEL: 'En présentiel',
  HYBRIDE: 'Hybride',
};

export function EventProposalForm({ form, error, submitted, submitting, onUpdateField, onSubmit }: Props) {
  return (
    <section id="proposer" className="scroll-mt-20 bg-card px-[clamp(1rem,4vw,3.5rem)] py-16 lg:py-24">
      <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="lg:sticky lg:top-28">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Bénévoles & partenaires</p>
          <h2 className="mt-3 font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold tracking-tight text-foreground">
            Une idée de rencontre ? Construisons-la ensemble.
          </h2>
          <p className="mt-5 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
            Proposez un salon, une découverte métier ou un atelier. L’équipe Hiboss étudiera votre demande et vous recontactera
            pour en préparer le format et les prochaines étapes.
          </p>
          <div className="mt-7 space-y-4">
            {[
              'Choisissez un thème utile aux élèves et aux jeunes.',
              'Précisez si la rencontre serait en ligne, en direct ou hybride.',
              'L’équipe vous recontactera avant toute annonce ou inscription.',
            ].map((text) => (
              <p key={text} className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                {text}
              </p>
            ))}
          </div>
          <p className="mt-7 rounded-2xl bg-background p-4 text-xs leading-relaxed text-muted-foreground">
            Cette demande ne confirme pas la création de l’événement. N’incluez pas d’informations personnelles concernant les élèves.
          </p>
        </div>

        <Card className="rounded-3xl bg-background/70 shadow-[0_25px_70px_-52px_rgba(30,36,48,0.45)]">
          <CardHeader>
            <CardTitle className="font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">
              Demande de création d’événement
            </CardTitle>
            <CardDescription>Présentez votre idée et vos disponibilités.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}
              {submitted && (
                <FeedbackAlert tone="success">
                  Merci ! Votre proposition a bien été transmise à l’équipe Hiboss.
                </FeedbackAlert>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Votre nom" htmlFor="event-proposal-name">
                  <Input
                    id="event-proposal-name"
                    required
                    autoComplete="name"
                    maxLength={80}
                    value={form.nomComplet}
                    onChange={(event) => onUpdateField('nomComplet', event.target.value)}
                    placeholder="Nom et prénom"
                    className="bg-card"
                  />
                </FormField>
                <FormField label="Votre adresse e-mail" htmlFor="event-proposal-email">
                  <Input
                    id="event-proposal-email"
                    required
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={form.email}
                    onChange={(event) => onUpdateField('email', event.target.value)}
                    placeholder="vous@exemple.org"
                    className="bg-card"
                  />
                </FormField>
                <FormField label="Association ou entreprise (facultatif)" htmlFor="event-proposal-org">
                  <Input
                    id="event-proposal-org"
                    maxLength={100}
                    value={form.organisation ?? ''}
                    onChange={(event) => onUpdateField('organisation', event.target.value)}
                    placeholder="Votre organisation"
                    className="bg-card"
                  />
                </FormField>
                <FormField label="Titre de votre idée" htmlFor="event-proposal-title">
                  <Input
                    id="event-proposal-title"
                    required
                    minLength={5}
                    maxLength={120}
                    value={form.titre}
                    onChange={(event) => onUpdateField('titre', event.target.value)}
                    placeholder="Ex. Rencontre autour des métiers du numérique"
                    className="bg-card"
                  />
                </FormField>
                <FormField label="Type de rencontre" htmlFor="event-proposal-type">
                  <NativeSelect
                    id="event-proposal-type"
                    value={form.type}
                    onChange={(event) => onUpdateField('type', event.target.value as EventProposalType)}
                    className="bg-card"
                  >
                    {Object.entries(typeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField label="Format souhaité" htmlFor="event-proposal-format">
                  <NativeSelect
                    id="event-proposal-format"
                    value={form.format}
                    onChange={(event) => onUpdateField('format', event.target.value as EventFormat)}
                    className="bg-card"
                  >
                    {Object.entries(formatLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </NativeSelect>
                </FormField>
                {form.format !== 'EN_LIGNE' && (
                  <FormField label="Ville ou lieu envisagé (facultatif)" htmlFor="event-proposal-place">
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="event-proposal-place"
                        maxLength={100}
                        value={form.lieu ?? ''}
                        onChange={(event) => onUpdateField('lieu', event.target.value)}
                        placeholder="Ville ou lieu"
                        className="bg-card pl-10"
                      />
                    </div>
                  </FormField>
                )}
                <FormField label="Période souhaitée (facultatif)" htmlFor="event-proposal-period">
                  <Input
                    id="event-proposal-period"
                    maxLength={80}
                    value={form.periodeSouhaitee ?? ''}
                    onChange={(event) => onUpdateField('periodeSouhaitee', event.target.value)}
                    placeholder="Ex. pendant les vacances scolaires"
                    className="bg-card"
                  />
                </FormField>
                <FormField
                  label="Décrivez votre proposition"
                  htmlFor="event-proposal-description"
                  className="sm:col-span-2"
                  hint={<span className="block text-right">{form.description.length}/1200</span>}
                >
                  <Textarea
                    id="event-proposal-description"
                    required
                    minLength={20}
                    maxLength={1200}
                    rows={5}
                    value={form.description}
                    onChange={(event) => onUpdateField('description', event.target.value)}
                    placeholder="À qui s’adresse cette rencontre ? Que pourront découvrir ou apprendre les participants ?"
                    className="resize-y bg-card"
                  />
                </FormField>
              </div>
              <Separator />
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted-foreground">
                  <Checkbox
                    checked={form.engagementBenevole}
                    onCheckedChange={(checked) => onUpdateField('engagementBenevole', Boolean(checked))}
                    className="mt-0.5"
                  />
                  <span>Je propose cette rencontre en tant que bénévole ou partenaire prêt à s’engager dans sa préparation.</span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted-foreground">
                  <Checkbox
                    checked={form.consentementCoordonnees}
                    onCheckedChange={(checked) => onUpdateField('consentementCoordonnees', Boolean(checked))}
                    className="mt-0.5"
                  />
                  <span>J’accepte que Hiboss utilise mes coordonnées pour étudier cette proposition et me recontacter.</span>
                </label>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="flex w-full max-w-[360px] mx-auto sm:w-auto sm:min-w-[180px] min-h-12 rounded-xl px-6 py-3"
              >
                {submitting ? 'Envoi en cours…' : 'Envoyer ma proposition'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

