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
import type { PublicPage } from '@/types/navigation';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';
import { publicAsset } from '@/lib/publicAsset';

const storysetCollabImg = publicAsset('assets/images/storyset/storyset_online_collab_1796713492681.webp');
const storysetContactImg = publicAsset('assets/images/storyset/storyset_contact_mentor_1796713494007.webp');
const storysetAwardsImg = publicAsset('assets/images/storyset/storyset_news_awards_1796713495397.webp');

const contributionActions = [
  {
    icon: BookOpen,
    title: 'Offrir un cours en ligne',
    text: 'Partagez votre savoir à distance et aidez les élèves à progresser dans une matière.',
    action: 'Proposer un cours',
    tint: 'bg-[#FDF2EE] text-[#C43914]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Proposer%20un%20cours%20sur%20TeachMe',
  },
  {
    icon: Award,
    title: 'Soutenir les parcours',
    text: 'Contribuez avec du matériel, des ressources ou des opportunités pour aider les jeunes à progresser.',
    action: 'Proposer une collaboration',
    tint: 'bg-[#FEF6E6] text-[#D97706]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Collaboration%20TeachMe',
  },
  {
    icon: GraduationCap,
    title: 'Devenir mentor bénévole',
    text: 'Mettez vos compétences au service de cours, d’ateliers ou d’un accompagnement à distance.',
    action: 'Rejoindre les mentors',
    tint: 'bg-[#EFF6FF] text-[#2563EB]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Devenir%20mentor%20sur%20TeachMe',
  },
  {
    icon: HeartHandshake,
    title: 'Accompagner un élève',
    text: 'Soutenez la réussite scolaire par l’entraide entre pairs et les séances de révision guidées.',
    action: 'Contacter l’équipe',
    tint: 'bg-[#ECFDF5] text-[#059669]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Accompagnement%20scolaire%20TeachMe',
  },
];

export function HomeImpactSections({
  onNavigateSection,
  onNavigatePage,
}: {
  onNavigateSection: (section: string) => void;
  onNavigatePage: (page: PublicPage) => void;
}) {
  return (
    <>
      <section id="evenements" className="relative scroll-mt-20 overflow-hidden bg-background px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16">
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 220 0 C 275 130, 520 105, 740 225 C 960 345, 1170 430, 1220 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 70 0 C 110 180, 345 340, 330 700"
          exitPercentDesktop={84.72}
          strokeOpacity={0.34}
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                Rencontres & découvertes
              </p>
              <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Le savoir se partage aussi en direct.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Salons étudiants, échanges avec des professionnels et ateliers bénévoles : des rencontres en ligne ou en présentiel pour aider chacun à imaginer la suite.
              </p>
              <p className="mt-3 text-xs font-semibold text-[#A82E0E]">
                Salon étudiant · Découverte métier · Atelier bénévole
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button type="button" onClick={() => onNavigateSection('evenements')}>
                  Voir tous les événements
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" onClick={() => onNavigateSection('evenements')}>
                  Proposer une rencontre
                  <CalendarDays className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <img
                src={storysetCollabImg}
                alt="Illustration d’élèves et d’une mentore collaborant lors d’un atelier en ligne"
                width={1200}
                height={675}
                loading="lazy"
                decoding="async"
                className="max-h-[56svh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="relative scroll-mt-20 overflow-hidden bg-card px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16">
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 1220 0 C 1140 165, 860 190, 675 315 C 485 445, 305 495, 240 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 330 0 C 285 210, 95 420, 80 700"
          exitPercentDesktop={16.67}
          strokeOpacity={0.32}
        />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 md:grid-cols-2">
          <div className="flex items-center justify-center">
            <img
              src={storysetAwardsImg}
              alt="Illustration d’élèves célébrant leurs progrès scolaires ensemble"
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
              className="max-h-[56svh] w-auto max-w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">À propos</p>
            <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Une communauté qui fait grandir le savoir.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              TeachMe est une plateforme indépendante d’entraide scolaire dédiée aux élèves, étudiants et mentors.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Son objectif : faciliter l’accès aux ressources pédagogiques, encourager le partage entre élèves et créer des occasions d’apprendre ensemble, dans un cadre bienveillant.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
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

      <section id="agir" className="relative scroll-mt-20 overflow-hidden bg-background px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16">
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 240 0 C 440 115, 860 40, 1110 120 C 1270 172, 1345 390, 1200 620"
          mobileViewBox="0 0 400 800"
          mobilePath="M 80 0 C 120 220, 355 430, 320 800"
          exitPercentDesktop={83.33}
          strokeOpacity={0.34}
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="max-w-2xl text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Agir avec TeachMe</p>
            <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Vos compétences peuvent ouvrir de nouvelles portes.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Partagez du temps, des cours ou des ressources pédagogiques avec les élèves et les jeunes apprenants sur TeachMe.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {contributionActions.map(({ icon: Icon, title, text, action, tint, href }) => (
              <Card key={title} className="rounded-3xl shadow-[0_16px_45px_-36px_rgba(30,36,48,0.35)] transition-transform duration-200 hover:-translate-y-0.5">
                <CardContent className="flex flex-1 flex-col p-6">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tint}`}>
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

      <section id="contact" className="relative scroll-mt-20 overflow-hidden border-t border-border bg-card px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16">
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 1200 0 C 1105 180, 910 330, 710 420 C 540 496, 400 545, 340 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 320 0 C 260 220, 120 440, 95 700"
          strokeOpacity={0.32}
        />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Contact</p>
            <h2 className="mt-3 max-w-2xl text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Une idée pour enrichir TeachMe ?
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pour proposer un cours, suggérer un atelier, poser une question technique ou rejoindre le projet, écrivez directement à l’équipe TeachMe.
            </p>
            <a
              href="mailto:razafimanantsoaamarah@gmail.com"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] underline decoration-[#C43914]/40 underline-offset-4 hover:decoration-[#C43914]"
            >
              <Mail className="h-4 w-4" />
              razafimanantsoaamarah@gmail.com
            </a>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="mailto:razafimanantsoaamarah@gmail.com?subject=Contact%20TeachMe"
                className={cn(buttonVariants({ size: 'lg' }))}
              >
                Écrire à TeachMe
                <Mail className="h-4 w-4" />
              </a>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigatePage('actualites')}
              >
                Lire les actualités
                <Newspaper className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <img
              src={storysetContactImg}
              alt="Illustration d’un élève échangeant par messagerie avec une mentore TeachMe"
              width={1200}
              height={675}
              loading="lazy"
              decoding="async"
              className="max-h-[56svh] w-auto max-w-full object-contain"
            />
          </div>
        </div>
      </section>
    </>
  );
}
