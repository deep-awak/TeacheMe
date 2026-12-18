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
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import mobileMentorSupportImg from '@/assets/images/mobile_mentor_support_real_1797401872329.jpg';
import mobileMissionCelebrateImg from '@/assets/images/mobile_mission_celebrate_real_1797401873321.jpg';

const eventFormats = [
  {
    title: 'Salon des études et des formations',
    category: 'Orientation',
    description: 'Rencontrez des étudiants, des écoles et des organismes de formation pour mieux imaginer la suite de votre parcours.',
    image: mobileEventsWorkshopImg,
    imageAlt: 'Jeunes étudiants échangeant ensemble autour de leurs études lors d’un atelier',
    icon: GraduationCap,
    formats: 'En ligne ou en direct',
    tint: 'bg-[#E0F2FE] text-[#0284C7]',
  },
  {
    title: 'À la découverte des métiers',
    category: 'Métiers',
    description: 'Posez vos questions à des professionnels bénévoles et découvrez leur quotidien, leurs compétences et leur parcours.',
    image: mobileMentorSupportImg,
    imageAlt: 'Rencontre d’orientation et d’accompagnement avec un mentor professionnel',
    icon: BriefcaseBusiness,
    formats: 'En ligne, en direct ou hybride',
    tint: 'bg-[#EFF6FF] text-[#2563EB]',
  },
  {
    title: 'Rencontre et atelier avec des bénévoles',
    category: 'Échanges',
    description: 'Participez à un atelier pratique, un échange de conseils ou une séance de questions-réponses avec la communauté.',
    image: mobileMissionCelebrateImg,
    imageAlt: 'Participants célébrant et apprenant ensemble lors d’un atelier communautaire',
    icon: UsersRound,
    formats: 'En ligne ou en présentiel',
    tint: 'bg-[#ECFDF5] text-[#059669]',
  },
];

export function EventHero({ onNavigateHome }: { onNavigateHome: () => void }) {
  return (
    <section className="bg-background px-[clamp(1rem,4vw,3.5rem)] pt-8 pb-20 sm:pb-24 lg:pt-12 lg:pb-24">
      <div className="mx-auto w-full max-w-7xl">
        <Button
          type="button"
          variant="ghost"
          onClick={onNavigateHome}
          className="-ml-2 text-muted-foreground hover:bg-[#E0F2FE] hover:text-[#0369A1]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>

        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
              <CalendarDays className="h-4 w-4" />
              Salon · Métiers · Orientation
            </p>
            <h1 className="mt-4 text-balance font-display text-[clamp(1.75rem,4.5vw,3rem)] leading-tight font-bold tracking-tight text-foreground">
              Des rencontres qui ouvrent le champ des possibles.
            </h1>
            <p className="mt-4 max-w-2xl text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
              Salons étudiants en ligne ou en direct, découverte des métiers et échanges avec des bénévoles : apprenons aussi en nous rencontrant.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#formats"
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'w-full max-w-[360px] mx-auto sm:w-auto sm:min-w-[180px] min-h-12 rounded-xl px-6 py-3',
                )}
              >
                Découvrir les rencontres
                <ArrowDown className="h-4 w-4" />
              </a>
              <a
                href="#proposer"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'w-full max-w-[360px] mx-auto sm:w-auto sm:min-w-[180px] min-h-12 rounded-xl px-6 py-3',
                )}
              >
                Proposer un événement
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground">
              {[
                { icon: MonitorPlay, label: 'À distance ou en direct' },
                { icon: BriefcaseBusiness, label: 'Des métiers à découvrir' },
                { icon: UsersRound, label: 'Des rencontres humaines' },
              ].map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-[#0284C7]" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="aspect-[4/3] w-full max-w-[500px] overflow-hidden rounded-3xl bg-[#F0F9FF] shadow-[0_24px_55px_-30px_rgba(2,132,199,0.28)]">
              <img
                src={mobileEventsWorkshopImg}
                alt="Rencontres éducatives et ateliers collaboratifs sur Hiboss"
                width={1200}
                height={900}
                decoding="sync"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function EventFormatCards() {
  return (
    <section id="formats" className="scroll-mt-24 px-[clamp(1rem,4vw,3.5rem)] py-16 lg:py-24">
      <div className="mx-auto w-full max-w-7xl">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Apprendre autrement</p>
            <h2 className="mt-3 text-balance font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold tracking-tight text-foreground">
              Des formats pour apprendre, choisir et oser.
            </h2>
            <p className="mt-4 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
              Voici les types de rencontres que bénévoles et partenaires peuvent proposer à la communauté.
            </p>
          </div>
          <a
            href="#proposer"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#0369A1] hover:text-[#0C4A6E]"
          >
            Imaginer une rencontre
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <FeedbackAlert tone="info" className="mt-8 border-[#BAE6FD] bg-[#E0F2FE] text-[#0369A1]">
          Les cartes présentent des formats possibles, pas des dates déjà confirmées. Les rendez-vous et leurs inscriptions seront annoncés par l’équipe Hiboss après validation des propositions.
        </FeedbackAlert>
        <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[clamp(1rem,2.5vw,2rem)]">
          {eventFormats.map(({ title, category, description, image, imageAlt, icon: Icon, formats, tint }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.35, delay: index * 0.07 }}
            >
              <Card className="group h-full gap-0 overflow-hidden rounded-3xl py-0 shadow-[0_20px_55px_-42px_rgba(30,36,48,0.4)] transition hover:-translate-y-1 hover:shadow-[0_28px_65px_-42px_rgba(30,36,48,0.45)]">
                <div className="relative aspect-[16/10] overflow-hidden border-b border-border/60 bg-[#F8FAFC]">
                  <img
                    src={image}
                    alt={imageAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1', tint)}>
                      <Icon className="h-3.5 w-3.5" />
                      {category}
                    </span>
                    <span className="text-muted-foreground">{formats}</span>
                  </div>
                  <h3 className="mt-4 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">{title}</h3>
                  <p className="mt-2.5 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">{description}</p>
                  <a
                    href="#proposer"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0369A1] hover:text-[#0C4A6E]"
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
