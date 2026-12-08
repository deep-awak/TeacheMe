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

const storysetCollabImg = publicAsset('assets/images/storyset/storyset_online_collab_1796713492681.webp');
const storysetContactImg = publicAsset('assets/images/storyset/storyset_contact_mentor_1796713494007.webp');
const storysetAwardsImg = publicAsset('assets/images/storyset/storyset_news_awards_1796713495397.webp');

const eventFormats = [
  {
    title: 'Salon des études et des formations',
    category: 'Orientation',
    description: 'Rencontrez des étudiants, des écoles et des organismes de formation pour mieux imaginer la suite de votre parcours.',
    image: storysetCollabImg,
    imageAlt: 'Illustration de jeunes échangeant autour de leurs études',
    icon: GraduationCap,
    formats: 'En ligne ou en direct',
    tint: 'bg-[#FDF2EE] text-[#C43914]',
  },
  {
    title: 'À la découverte des métiers',
    category: 'Métiers',
    description: 'Posez vos questions à des professionnels bénévoles et découvrez leur quotidien, leurs compétences et leur parcours.',
    image: storysetContactImg,
    imageAlt: 'Illustration d’une rencontre à distance avec un mentor professionnel',
    icon: BriefcaseBusiness,
    formats: 'En ligne, en direct ou hybride',
    tint: 'bg-[#EFF6FF] text-[#2563EB]',
  },
  {
    title: 'Rencontre et atelier avec des bénévoles',
    category: 'Échanges',
    description: 'Participez à un atelier pratique, un échange de conseils ou une séance de questions-réponses avec la communauté.',
    image: storysetAwardsImg,
    imageAlt: 'Illustration de participants apprenant et célébrant ensemble',
    icon: UsersRound,
    formats: 'En ligne ou en présentiel',
    tint: 'bg-[#ECFDF5] text-[#059669]',
  },
];

export function EventHero({ onNavigateHome }: { onNavigateHome: () => void }) {
  return (
    <section className="bg-background px-5 pt-8 pb-20 sm:px-8 sm:pb-24 lg:px-10 lg:pt-12 lg:pb-24">
      <div className="mx-auto max-w-7xl">
        <Button
          type="button"
          variant="ghost"
          onClick={onNavigateHome}
          className="-ml-2 text-muted-foreground hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>

        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
              <CalendarDays className="h-4 w-4" />
              Salon · Métiers · Orientation
            </p>
            <h1 className="mt-4 text-balance font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Des rencontres qui ouvrent le champ des possibles.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Salons étudiants en ligne ou en direct, découverte des métiers et échanges avec des bénévoles : apprenons aussi en nous rencontrant.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#formats"
                className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}
              >
                Découvrir les rencontres
                <ArrowDown className="h-4 w-4" />
              </a>
              <a
                href="#proposer"
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-full')}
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
                  <Icon className="h-4 w-4 shrink-0 text-[#C43914]" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center">
            <img
              src={storysetCollabImg}
              alt="Illustration de rencontres éducatives en ligne sur TeachMe"
              width={1200}
              height={675}
              decoding="sync"
              className="w-full max-w-2xl object-contain"
            />
          </div>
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
            <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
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
          {eventFormats.map(({ title, category, description, image, imageAlt, icon: Icon, formats, tint }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.35, delay: index * 0.07 }}
            >
              <Card className="group h-full gap-0 overflow-hidden rounded-3xl py-0 shadow-[0_20px_55px_-42px_rgba(30,36,48,0.4)] transition hover:-translate-y-1 hover:shadow-[0_28px_65px_-42px_rgba(30,36,48,0.45)]">
                <div className="relative aspect-[16/10] overflow-hidden border-b border-border/60 bg-white">
                  <img
                    src={image}
                    alt={imageAlt}
                    loading="lazy"
                    className="h-full w-full object-contain p-2 transition duration-500 group-hover:scale-[1.03]"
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
                  <h3 className="mt-4 font-display text-xl font-semibold text-foreground">{title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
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
