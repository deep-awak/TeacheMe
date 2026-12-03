import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  GraduationCap,
  MonitorPlay,
  UsersRound,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Button, Card, CardContent, FeedbackAlert, buttonVariants } from '@/components/ui';
import { cn } from 'cn';
import { publicAsset } from '@/lib/publicAsset';

const eventFormats = [
  {
    title: 'Salon des études et des formations',
    category: 'Orientation',
    description: 'Rencontrez des étudiants, des écoles et des organismes de formation pour mieux imaginer la suite de votre parcours.',
    image: publicAsset('assets/images/online-collaboration.webp'),
    imageAlt: 'Des jeunes échangent autour de leurs études',
    icon: GraduationCap,
    formats: 'En ligne ou en direct',
  },
  {
    title: 'À la découverte des métiers',
    category: 'Métiers',
    description: 'Posez vos questions à des professionnels bénévoles et découvrez leur quotidien, leurs compétences et leur parcours.',
    image: publicAsset('assets/images/contact-online.webp'),
    imageAlt: 'Une rencontre à distance avec un professionnel',
    icon: BriefcaseBusiness,
    formats: 'En ligne, en direct ou hybride',
  },
  {
    title: 'Rencontre et atelier avec des bénévoles',
    category: 'Échanges',
    description: 'Participez à un atelier pratique, un échange de conseils ou une séance de questions-réponses avec la communauté.',
    image: publicAsset('assets/images/online-collaboration.webp'),
    imageAlt: 'Des participants apprennent ensemble',
    icon: UsersRound,
    formats: 'En ligne ou en présentiel',
  },
];

export function EventHero({ onNavigateHome }: { onNavigateHome: () => void }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#8F280F] text-white">
      <img src={publicAsset('assets/images/online-collaboration.webp')} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#5B180D]/95 via-[#8F280F]/85 to-[#C43914]/65" />
      <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
        <Button
          type="button"
          variant="ghost"
          onClick={onNavigateHome}
          className="-ml-2 text-white/90 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>
        <div className="mt-10 max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
            <CalendarDays className="h-4 w-4" />Salon · Métiers · Orientation
          </p>
          <h1 className="mt-6 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Des rencontres qui ouvrent le champ des possibles.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            Salons étudiants en ligne ou en direct, découverte des métiers et échanges avec des bénévoles : apprenons aussi en nous rencontrant.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#formats"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'rounded-full bg-white text-[#A82E0E] hover:-translate-y-0.5 hover:bg-[#FFF7F4]',
              )}
            >
              Découvrir les rencontres
              <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#proposer"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'rounded-full border-white/60 bg-white/10 text-white hover:bg-white/20 hover:text-white',
              )}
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
              <Icon className="h-5 w-5 shrink-0 text-[#FFD4C8]" />{label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EventFormatCards() {
  return (
    <section id="formats" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Apprendre autrement</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Des formats pour apprendre, choisir et oser.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Voici les types de rencontres que bénévoles et partenaires peuvent proposer à la communauté.
            </p>
          </div>
          <a
            href="#proposer"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
          >
            Imaginer une rencontre
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <FeedbackAlert tone="info" className="mt-8 border-[#F3CFC4] bg-[#FDF2EE] text-[#8F280F]">
          Les cartes présentent des formats possibles, pas des dates déjà confirmées. Les rendez-vous et leurs inscriptions seront annoncés par l’équipe TeachMe après validation des propositions.
        </FeedbackAlert>
        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {eventFormats.map(({ title, category, description, image, imageAlt, icon: Icon, formats }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.35, delay: index * 0.07 }}
            >
              <Card className="group h-full gap-0 rounded-3xl py-0 shadow-[0_20px_55px_-42px_rgba(30,36,48,0.5)] transition hover:-translate-y-1 hover:shadow-[0_28px_65px_-42px_rgba(30,36,48,0.55)]">
                <div className="relative h-56 overflow-hidden bg-muted">
                  <img src={image} alt={imageAlt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/75 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                    {category}
                  </span>
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 text-sm font-medium text-white">
                    <Icon className="h-4 w-4" />{formats}
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="font-display text-xl font-semibold text-foreground">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
                  <a
                    href="#proposer"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                  >
                    Proposer ce format
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </a>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

