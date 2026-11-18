import type { FormEvent } from 'react';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import type { CreateEventProposalInput, EventFormat, EventProposalType } from '@teachme/shared';

const fieldClassName =
  'w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-3 text-sm text-[#1E2430] outline-none transition placeholder:text-[#8991A0] focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10';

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
    <section id="proposer" className="scroll-mt-20 bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="lg:sticky lg:top-28">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Bénévoles & partenaires</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">
            Une idée de rencontre ? Construisons-la ensemble.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#525C6E]">
            Proposez un salon, une découverte métier ou un atelier. L’équipe TeachMe étudiera votre demande et vous recontactera
            pour en préparer le format et les prochaines étapes.
          </p>
          <div className="mt-7 space-y-4">
            {[
              'Choisissez un thème utile aux élèves et aux jeunes.',
              'Précisez si la rencontre serait en ligne, en direct ou hybride.',
              'L’équipe vous recontactera avant toute annonce ou inscription.',
            ].map((text) => (
              <p key={text} className="flex items-start gap-3 text-sm leading-relaxed text-[#525C6E]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#C43914]" />
                {text}
              </p>
            ))}
          </div>
          <p className="mt-7 rounded-2xl bg-[#FAF9F7] p-4 text-xs leading-relaxed text-[#525C6E]">
            Cette demande ne confirme pas la création de l’événement. N’incluez pas d’informations personnelles concernant les élèves.
          </p>
        </div>

        <form onSubmit={onSubmit} className="rounded-3xl border border-[#E7E3DD] bg-[#FAF9F7] p-5 shadow-[0_25px_70px_-52px_rgba(30,36,48,0.45)] sm:p-8">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#1E2430]">Demande de création d’événement</h3>
            <p className="mt-1 text-sm text-[#525C6E]">Présentez votre idée et vos disponibilités.</p>
          </div>
          {error && <p role="alert" className="mt-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">{error}</p>}
          {submitted && (
            <p role="status" className="mt-5 rounded-xl border border-[#B7E4C7] bg-[#F0FFF4] px-4 py-3 text-sm text-[#166534]">
              Merci ! Votre proposition a bien été transmise à l’équipe TeachMe.
            </p>
          )}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#1E2430]">
              Votre nom
              <input required autoComplete="name" maxLength={80} value={form.nomComplet} onChange={(event) => onUpdateField('nomComplet', event.target.value)} placeholder="Nom et prénom" className={`${fieldClassName} mt-2`} />
            </label>
            <label className="text-sm font-medium text-[#1E2430]">
              Votre adresse e-mail
              <input required type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => onUpdateField('email', event.target.value)} placeholder="vous@exemple.org" className={`${fieldClassName} mt-2`} />
            </label>
            <label className="text-sm font-medium text-[#1E2430]">
              Association ou entreprise <span className="font-normal text-[#788296]">(facultatif)</span>
              <input maxLength={100} value={form.organisation ?? ''} onChange={(event) => onUpdateField('organisation', event.target.value)} placeholder="Votre organisation" className={`${fieldClassName} mt-2`} />
            </label>
            <label className="text-sm font-medium text-[#1E2430]">
              Titre de votre idée
              <input required minLength={5} maxLength={120} value={form.titre} onChange={(event) => onUpdateField('titre', event.target.value)} placeholder="Ex. Rencontre autour des métiers du numérique" className={`${fieldClassName} mt-2`} />
            </label>
            <label className="text-sm font-medium text-[#1E2430]">
              Type de rencontre
              <select value={form.type} onChange={(event) => onUpdateField('type', event.target.value as EventProposalType)} className={`${fieldClassName} mt-2`}>
                {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-[#1E2430]">
              Format souhaité
              <select value={form.format} onChange={(event) => onUpdateField('format', event.target.value as EventFormat)} className={`${fieldClassName} mt-2`}>
                {Object.entries(formatLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {form.format !== 'EN_LIGNE' && (
              <label className="text-sm font-medium text-[#1E2430]">
                Ville ou lieu envisagé <span className="font-normal text-[#788296]">(facultatif)</span>
                <span className="relative mt-2 block">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" />
                  <input maxLength={100} value={form.lieu ?? ''} onChange={(event) => onUpdateField('lieu', event.target.value)} placeholder="Ville ou lieu" className={`${fieldClassName} pl-10`} />
                </span>
              </label>
            )}
            <label className="text-sm font-medium text-[#1E2430]">
              Période souhaitée <span className="font-normal text-[#788296]">(facultatif)</span>
              <input maxLength={80} value={form.periodeSouhaitee ?? ''} onChange={(event) => onUpdateField('periodeSouhaitee', event.target.value)} placeholder="Ex. pendant les vacances scolaires" className={`${fieldClassName} mt-2`} />
            </label>
            <label className="text-sm font-medium text-[#1E2430] sm:col-span-2">
              Décrivez votre proposition
              <textarea required minLength={20} maxLength={1200} rows={5} value={form.description} onChange={(event) => onUpdateField('description', event.target.value)} placeholder="À qui s’adresse cette rencontre ? Que pourront découvrir ou apprendre les participants ?" className={`${fieldClassName} mt-2 resize-y`} />
              <span className="mt-1 block text-right text-xs font-normal text-[#788296]">{form.description.length}/1200</span>
            </label>
          </div>
          <div className="mt-6 space-y-3 border-t border-[#E7E3DD] pt-5">
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#525C6E]">
              <input type="checkbox" checked={form.engagementBenevole} onChange={(event) => onUpdateField('engagementBenevole', event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#C43914]" />
              <span>Je propose cette rencontre en tant que bénévole ou partenaire prêt à s’engager dans sa préparation.</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#525C6E]">
              <input type="checkbox" checked={form.consentementCoordonnees} onChange={(event) => onUpdateField('consentementCoordonnees', event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#C43914]" />
              <span>J’accepte que TeachMe utilise mes coordonnées pour étudier cette proposition et me recontacter.</span>
            </label>
          </div>
          <button type="submit" disabled={submitting} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C43914] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
            {submitting ? 'Envoi en cours…' : 'Envoyer ma proposition'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
