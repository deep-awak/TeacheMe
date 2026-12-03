import {
  ArrowDown,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  Mail,
  Newspaper,
} from 'lucide-react';
import { Button, Card, CardContent, buttonVariants } from '@/components/ui';
import { cn } from 'cn';
import { publicAsset } from '@/lib/publicAsset';
import type { PublicPage } from '@/types/navigation';

const contributionActions = [
  {
    icon: BookOpen,
    title: 'Offrir un cours en ligne',
    text: 'Partagez votre savoir à distance et aidez les élèves à progresser dans une matière.',
    action: 'Proposer un cours',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Proposer%20un%20cours%20sur%20TeachMe',
  },
  {
    icon: Award,
    title: 'Soutenir les parcours',
    text: 'Contribuez avec du matériel, des ressources ou des opportunités pour aider les jeunes à progresser.',
    action: 'Proposer une collaboration',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Collaboration%20TeachMe',
  },
  {
    icon: GraduationCap,
    title: 'Devenir mentor bénévole',
    text: 'Mettez vos compétences au service de cours, d’ateliers ou d’un accompagnement à distance.',
    action: 'Rejoindre les mentors',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Devenir%20mentor%20sur%20TeachMe',
  },
  {
    icon: HeartHandshake,
    title: 'Accompagner un élève',
    text: 'Soutenez la réussite scolaire par l’entraide entre pairs et les séances de révision guidées.',
    action: 'Contacter l’équipe',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Accompagnement%20scolaire%20TeachMe',
  },
];

function OnlineLearningPhoto() {
  return (
    <figure className="relative min-h-[320px] overflow-hidden rounded-[2rem] sm:min-h-[420px]">
      <img
        src={publicAsset('assets/images/online-collaboration.webp')}
        alt="Un groupe partage des ressources sur ordinateur"
        width={1200}
        height={771}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <figcaption className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-xl bg-white/95 px-4 py-3 text-sm font-semibold text-foreground shadow-lg sm:bottom-6 sm:left-6">
        <HeartHandshake className="h-5 w-5 text-primary" />
        Apprendre ensemble
      </figcaption>
    </figure>
  );
}

export function HomeImpactSections({
  onNavigateSection,
  onNavigatePage,
}: {
  onNavigateSection: (section: string) => void;
  onNavigatePage: (page: PublicPage) => void;
}) {
  return (
    <>
      <section id="evenements" className="scroll-mt-8 overflow-hidden bg-background px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Rencontres & découvertes</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Le savoir se partage aussi en direct.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Salons étudiants, échanges avec des professionnels et ateliers bénévoles : des rencontres en ligne ou en présentiel
                pour aider chacun à imaginer la suite.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button type="button" onClick={() => onNavigateSection('evenements')} className="rounded-full">
                  Voir tous les événements
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" onClick={() => onNavigateSection('evenements')} className="rounded-full">
                  Proposer une rencontre
                  <CalendarDays className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="relative min-h-[310px] overflow-hidden rounded-3xl bg-[#8F280F]">
              <img
                src={publicAsset('assets/images/online-collaboration.webp')}
                alt="Des participants échangent lors d'une rencontre éducative"
                width={1200}
                height={771}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#43130D]/90 via-[#6F1C0E]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">À découvrir sur TeachMe</p>
                <p className="mt-2 max-w-lg font-display text-2xl font-semibold leading-snug text-white sm:text-3xl">
                  Une rencontre peut révéler une vocation.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-white">
                  {['Salon étudiant', 'Découverte métier', 'Atelier bénévole'].map((format) => (
                    <span key={format} className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-8 bg-card px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <OnlineLearningPhoto />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">À propos</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Une communauté qui fait grandir le savoir.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              TeachMe est une plateforme indépendante d’entraide scolaire dédiée aux élèves, étudiants et mentors.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Son objectif : faciliter l’accès aux ressources pédagogiques, encourager le partage
              entre élèves et créer des occasions d’apprendre ensemble, dans un cadre bienveillant.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5">
              <Button
                type="button"
                variant="link"
                onClick={() => onNavigateSection('fonctionnement')}
                className="h-auto px-0 font-semibold text-primary"
              >
                Voir comment ça marche
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="link"
                onClick={() => onNavigatePage('actualites')}
                className="h-auto px-0 font-semibold text-[#A82E0E]"
              >
                Actualités TeachMe
                <Newspaper className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="agir" className="scroll-mt-8 bg-background px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Agir avec TeachMe</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Vos compétences peuvent ouvrir de nouvelles portes.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Partagez du temps, des cours ou des ressources pédagogiques avec les élèves et les jeunes apprenants sur TeachMe.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {contributionActions.map(({ icon: Icon, title, text, action, href }) => (
              <Card key={title} className="rounded-3xl shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)]">
                <CardContent className="flex flex-1 flex-col">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF2EE] text-primary">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-semibold text-foreground">{title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  <a
                    href={href}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                  >
                    {action}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#1E2430] text-white">
          <img
            src={publicAsset('assets/images/contact-online.webp')}
            alt=""
            aria-hidden="true"
            width={1200}
            height={675}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#1E2430]/80 to-[#1E2430]/55" />
          <div className="relative grid gap-8 p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center lg:p-14">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">Contact</p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Une idée pour enrichir TeachMe ?
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                Pour proposer un cours, suggérer un atelier, poser une question technique ou rejoindre le projet, écrivez directement à l’équipe TeachMe.
              </p>
              <a
                href="mailto:razafimanantsoaamarah@gmail.com"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white"
              >
                <Mail className="h-4 w-4" />
                razafimanantsoaamarah@gmail.com
              </a>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a
                href="mailto:razafimanantsoaamarah@gmail.com?subject=Contact%20TeachMe"
                className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}
              >
                Écrire à TeachMe
                <Mail className="h-4 w-4" />
              </a>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigatePage('actualites')}
                className="rounded-full border-white/70 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                Lire les actualités
                <Newspaper className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
