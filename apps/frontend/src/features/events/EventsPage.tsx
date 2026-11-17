import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  MapPin,
  MonitorPlay,
  UsersRound,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  CreateEventProposalSchema,
  type CreateEventProposalInput,
  type EventFormat,
  type EventProposalType,
} from '../../shared/schemas';

type EventsPageProps = {
  onNavigateHome: () => void;
  onSubmitProposal: (input: CreateEventProposalInput) => Promise<void>;
};

const eventFormats: Array<{
  title: string;
  category: string;
  description: string;
  image: string;
  imageAlt: string;
  icon: typeof GraduationCap;
  formats: string;
}> = [
  {
    title: 'Salon des études et des formations',
    category: 'Orientation',
    description: 'Rencontrez des étudiants, des écoles et des organismes de formation pour mieux imaginer la suite de votre parcours.',
    image: '/images/online-collaboration.webp',
    imageAlt: 'Des jeunes échangent autour de leurs études',
    icon: GraduationCap,
    formats: 'En ligne ou en direct',
  },
  {
    title: 'À la découverte des métiers',
    category: 'Métiers',
    description: 'Posez vos questions à des professionnels bénévoles et découvrez leur quotidien, leurs compétences et leur parcours.',
    image: '/images/contact-online.webp',
    imageAlt: 'Une rencontre à distance avec un professionnel',
    icon: BriefcaseBusiness,
    formats: 'En ligne, en direct ou hybride',
  },
  {
    title: 'Rencontre et atelier avec des bénévoles',
    category: 'Échanges',
    description: 'Participez à un atelier pratique, un échange de conseils ou une séance de questions-réponses avec la communauté.',
    image: '/peer.jpg',
    imageAlt: 'Des participants apprennent ensemble',
    icon: UsersRound,
    formats: 'En ligne ou en présentiel',
  },
];

const formatLabels: Record<EventFormat, string> = {
  EN_LIGNE: 'En ligne',
  PRESENTIEL: 'En présentiel',
  HYBRIDE: 'Hybride',
};

const typeLabels: Record<EventProposalType, string> = {
  SALON_ETUDIANT: 'Salon étudiant',
  DECOUVERTE_METIERS: 'Découverte des métiers',
  ATELIER_ORIENTATION: 'Atelier ou orientation',
  AUTRE: 'Autre rencontre',
};

const emptyProposal: CreateEventProposalInput = {
  nomComplet: '',
  email: '',
  organisation: '',
  titre: '',
  type: 'SALON_ETUDIANT',
  format: 'EN_LIGNE',
  lieu: '',
  periodeSouhaitee: '',
  description: '',
  engagementBenevole: false,
  consentementCoordonnees: false,
};

const fieldClassName =
  'w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-3 text-sm text-[#1E2430] outline-none transition placeholder:text-[#8991A0] focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10';

export function EventsPage({ onNavigateHome, onSubmitProposal }: EventsPageProps) {
  const [form, setForm] = useState<CreateEventProposalInput>(emptyProposal);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const updateField = <K extends keyof CreateEventProposalInput>(
    key: K,
    value: CreateEventProposalInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
    setSubmitted(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = CreateEventProposalSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Veuillez vérifier les informations saisies.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitProposal(parsed.data);
      setForm(emptyProposal);
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'La demande n’a pas pu être envoyée.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-[#8F280F] text-white">
        <img
          src="/images/online-collaboration.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#5B180D]/95 via-[#8F280F]/85 to-[#C43914]/65" />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/85 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à l’accueil
          </button>
          <div className="mt-12 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
              <CalendarDays className="h-4 w-4" />
              Salon · Métiers · Orientation
            </p>
            <h1 className="mt-6 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Des rencontres qui ouvrent le champ des possibles.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              Salons étudiants en ligne ou en direct, découverte des métiers et échanges avec des bénévoles :
              apprenons aussi en nous rencontrant.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#formats"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#A82E0E] transition hover:-translate-y-0.5 hover:bg-[#FFF7F4]"
              >
                Découvrir les rencontres
                <ArrowDown className="h-4 w-4" />
              </a>
              <a
                href="#proposer"
                className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Proposer un événement
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="mt-12 grid max-w-3xl gap-3 sm:grid-cols-3">
            {[
              { icon: MonitorPlay, label: 'À distance ou en direct' },
              { icon: BriefcaseBusiness, label: 'Des métiers à découvrir' },
              { icon: UsersRound, label: 'Des rencontres humaines' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-white/20 bg-[#39120D]/25 px-4 py-3 text-sm font-medium text-white/90 backdrop-blur-sm">
                <Icon className="h-5 w-5 shrink-0 text-[#FFD4C8]" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="formats" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Apprendre autrement</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">
                Des formats pour apprendre, choisir et oser.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#525C6E]">
                Voici les types de rencontres que bénévoles et partenaires peuvent proposer à la communauté.
              </p>
            </div>
            <a href="#proposer" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]">
              Imaginer une rencontre
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 rounded-2xl border border-[#F3CFC4] bg-[#FDF2EE] px-5 py-4 text-sm leading-relaxed text-[#8F280F]">
            Les cartes présentent des formats possibles, pas des dates déjà confirmées. Les rendez-vous et leurs inscriptions
            seront annoncés par l’équipe TeachMe après validation des propositions.
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {eventFormats.map(({ title, category, description, image, imageAlt, icon: Icon, formats }, index) => (
              <motion.article
                key={title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.35, delay: index * 0.07 }}
                className="group overflow-hidden rounded-3xl border border-[#E7E3DD] bg-white shadow-[0_20px_55px_-42px_rgba(30,36,48,0.5)] transition hover:-translate-y-1 hover:shadow-[0_28px_65px_-42px_rgba(30,36,48,0.55)]"
              >
                <div className="relative h-56 overflow-hidden bg-[#F3F1ED]">
                  <img src={image} alt={imageAlt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/75 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                    {category}
                  </span>
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 text-sm font-medium text-white">
                    <Icon className="h-4 w-4" />
                    {formats}
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-xl font-semibold text-[#1E2430]">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#525C6E]">{description}</p>
                  <a href="#proposer" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]">
                    Proposer ce format
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </a>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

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

          <form onSubmit={handleSubmit} className="rounded-3xl border border-[#E7E3DD] bg-[#FAF9F7] p-5 shadow-[0_25px_70px_-52px_rgba(30,36,48,0.45)] sm:p-8">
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
                <input required autoComplete="name" maxLength={80} value={form.nomComplet} onChange={(event) => updateField('nomComplet', event.target.value)} placeholder="Nom et prénom" className={`${fieldClassName} mt-2`} />
              </label>
              <label className="text-sm font-medium text-[#1E2430]">
                Votre adresse e-mail
                <input required type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="vous@exemple.org" className={`${fieldClassName} mt-2`} />
              </label>
              <label className="text-sm font-medium text-[#1E2430]">
                Association ou entreprise <span className="font-normal text-[#788296]">(facultatif)</span>
                <input maxLength={100} value={form.organisation ?? ''} onChange={(event) => updateField('organisation', event.target.value)} placeholder="Votre organisation" className={`${fieldClassName} mt-2`} />
              </label>
              <label className="text-sm font-medium text-[#1E2430]">
                Titre de votre idée
                <input required minLength={5} maxLength={120} value={form.titre} onChange={(event) => updateField('titre', event.target.value)} placeholder="Ex. Rencontre autour des métiers du numérique" className={`${fieldClassName} mt-2`} />
              </label>
              <label className="text-sm font-medium text-[#1E2430]">
                Type de rencontre
                <select value={form.type} onChange={(event) => updateField('type', event.target.value as EventProposalType)} className={`${fieldClassName} mt-2`}>
                  {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-[#1E2430]">
                Format souhaité
                <select value={form.format} onChange={(event) => updateField('format', event.target.value as EventFormat)} className={`${fieldClassName} mt-2`}>
                  {Object.entries(formatLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              {form.format !== 'EN_LIGNE' && (
                <label className="text-sm font-medium text-[#1E2430]">
                  Ville ou lieu envisagé <span className="font-normal text-[#788296]">(facultatif)</span>
                  <span className="relative mt-2 block">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" />
                    <input maxLength={100} value={form.lieu ?? ''} onChange={(event) => updateField('lieu', event.target.value)} placeholder="Ville ou lieu" className={`${fieldClassName} pl-10`} />
                  </span>
                </label>
              )}
              <label className="text-sm font-medium text-[#1E2430]">
                Période souhaitée <span className="font-normal text-[#788296]">(facultatif)</span>
                <input maxLength={80} value={form.periodeSouhaitee ?? ''} onChange={(event) => updateField('periodeSouhaitee', event.target.value)} placeholder="Ex. pendant les vacances scolaires" className={`${fieldClassName} mt-2`} />
              </label>
              <label className="text-sm font-medium text-[#1E2430] sm:col-span-2">
                Décrivez votre proposition
                <textarea required minLength={20} maxLength={1200} rows={5} value={form.description} onChange={(event) => updateField('description', event.target.value)} placeholder="À qui s’adresse cette rencontre ? Que pourront découvrir ou apprendre les participants ?" className={`${fieldClassName} mt-2 resize-y`} />
                <span className="mt-1 block text-right text-xs font-normal text-[#788296]">{form.description.length}/1200</span>
              </label>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#E7E3DD] pt-5">
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#525C6E]">
                <input type="checkbox" checked={form.engagementBenevole} onChange={(event) => updateField('engagementBenevole', event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#C43914]" />
                <span>Je propose cette rencontre en tant que bénévole ou partenaire prêt à s’engager dans sa préparation.</span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#525C6E]">
                <input type="checkbox" checked={form.consentementCoordonnees} onChange={(event) => updateField('consentementCoordonnees', event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#C43914]" />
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
    </main>
  );
}
