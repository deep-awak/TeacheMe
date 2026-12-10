import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  Mail,
  Newspaper,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui';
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
    kicker: 'Partage de savoir',
    title: 'Offrir un cours en ligne',
    text: 'Publiez une leçon ou une fiche claire pour aider les élèves du CP à la Terminale.',
    action: 'Proposer un cours',
    cardClass: 'bg-[#FFE6DC] text-[#1E2430]',
    iconClass: 'bg-[#C43914] text-white',
    kickerClass: 'text-[#A82E0E]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Proposer%20un%20cours%20sur%20Hiboss',
  },
  {
    icon: Award,
    kicker: 'Ressources & dons',
    title: 'Soutenir les parcours',
    text: 'Contribuez avec du matériel, des manuels ou des prix pour motiver chaque progrès.',
    action: 'Collaborer',
    cardClass: 'bg-[#FEF1C7] text-[#1E2430]',
    iconClass: 'bg-[#D97706] text-white',
    kickerClass: 'text-[#9A4E04]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Collaboration%20Hiboss',
  },
  {
    icon: GraduationCap,
    kicker: 'Mentorat bénévole',
    title: 'Devenir mentor bénévole',
    text: 'Animez un atelier hebdomadaire ou répondez aux questions des élèves en direct.',
    action: 'Rejoindre',
    cardClass: 'bg-[#DBEAFE] text-[#1E2430]',
    iconClass: 'bg-[#1D4ED8] text-white',
    kickerClass: 'text-[#1E40AF]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Devenir%20mentor%20sur%20Hiboss',
  },
  {
    icon: HeartHandshake,
    kicker: 'Entraide scolaire',
    title: 'Accompagner un élève',
    text: 'Encouragez la confiance et la réussite par des séances de révision guidées.',
    action: 'Contacter',
    cardClass: 'bg-[#D8F5DF] text-[#1E2430]',
    iconClass: 'bg-[#15803D] text-white',
    kickerClass: 'text-[#166534]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Accompagnement%20scolaire%20Hiboss',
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
      <section
        id="evenements"
        className="relative scroll-mt-20 overflow-hidden bg-[#FFFDF9] px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 220 0 C 275 130, 520 105, 740 225 C 960 345, 1170 430, 1220 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 70 0 C 110 180, 345 340, 330 700"
          exitPercentDesktop={84.72}
          strokeOpacity={0.34}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-center lg:gap-12">
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
                Rencontres & découvertes
              </p>
              <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
                Le savoir se partage aussi en direct.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
                Salons étudiants, échanges avec des professionnels et ateliers bénévoles : des rencontres en ligne ou en présentiel pour donner envie d’apprendre et imaginer la suite.
              </p>
              <p className="mt-3 text-xs font-semibold text-[#1D4ED8]">
                Salon étudiant · Découverte métier · Atelier bénévole
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button type="button" size="lg" onClick={() => onNavigateSection('evenements')}>
                  Voir tous les événements
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={() => onNavigateSection('evenements')}>
                  Proposer une rencontre
                  <CalendarDays className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-end justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFE6DC]/75 via-[#FEF6DC]/75 to-[#EBF3FF]/80 px-6 pt-6 pb-0 sm:px-8 sm:pt-8 sm:pb-0">
              <img
                src={storysetCollabImg}
                alt="Illustration d’élèves et d’une mentore collaborant lors d’un atelier en ligne"
                width={1200}
                height={896}
                loading="lazy"
                decoding="async"
                className="block max-h-[50svh] w-auto max-w-full object-contain object-bottom"
              />
            </div>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="relative scroll-mt-20 overflow-hidden bg-white px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 1220 0 C 1140 165, 860 190, 675 315 C 485 445, 305 495, 240 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 330 0 C 285 210, 95 420, 80 700"
          exitPercentDesktop={16.67}
          strokeOpacity={0.32}
        />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="flex items-end justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#DBEAFE]/75 via-[#D8F5DF]/65 to-[#FEF6DC]/75 px-6 pt-6 pb-0 sm:px-8 sm:pt-8 sm:pb-0">
            <img
              src={storysetAwardsImg}
              alt="Illustration d’élèves célébrant leurs progrès scolaires ensemble"
              width={1200}
              height={896}
              loading="lazy"
              decoding="async"
              className="block max-h-[50svh] w-auto max-w-full object-contain object-bottom"
            />
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
              À propos
            </p>
            <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
              Une communauté qui fait grandir le savoir.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              Hiboss est une plateforme indépendante d’entraide scolaire inspirée du mot malagasy « boss » (allons à l’école), pour les élèves du CP à la Terminale, les étudiants et les mentors.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Parce que l’école est notre plus bel héritage et la source de savoir incontestable, notre mission est de rendre les ressources pédagogiques accessibles et motivantes pour tous.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection('fonctionnement')}
              >
                Voir comment ça marche
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigatePage('actualites')}
              >
                Actualités Hiboss
                <Newspaper className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="agir"
        className="relative scroll-mt-20 overflow-hidden bg-[#F4F8FF] px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 240 0 C 440 115, 860 40, 1110 120 C 1270 172, 1345 390, 1200 620"
          mobileViewBox="0 0 400 800"
          mobilePath="M 80 0 C 120 220, 355 430, 320 800"
          exitPercentDesktop={83.33}
          strokeOpacity={0.34}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-stretch lg:gap-10">
            {/* Left column: Z-pattern header + motivating cobalt spotlight banner */}
            <div className="flex flex-col justify-between gap-6 text-left">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
                  Agir avec Hiboss
                </p>
                <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
                  Vos compétences peuvent ouvrir de nouvelles portes.
                </h2>
                <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
                  Partagez du temps, des cours ou des ressources pédagogiques pour motiver les élèves du CP à la Terminale sur Hiboss.
                </p>
              </div>

              <div className="flex flex-col justify-between gap-6 rounded-3xl bg-[#1D4ED8] p-7 text-white shadow-[0_22px_45px_-24px_rgba(29,78,216,0.48)]">
                <div>
                  <p className="text-xs font-semibold text-[#FDE68A]">
                    Du CP à la Terminale
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug sm:text-2xl">
                    Chaque geste d’entraide donne de l’élan à toute une classe.
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                    Un résumé illustré, une heure d’atelier en ligne ou un conseil d’orientation aide un élève à croire en ses capacités.
                  </p>
                </div>
                <div>
                  <a
                    href="mailto:razafimanantsoaamarah@gmail.com?subject=Agir%20avec%20Hiboss"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'lg' }),
                      'border-transparent bg-white text-[#1D4ED8] hover:bg-[#FDE68A] hover:text-[#1E2430]',
                    )}
                  >
                    Participer maintenant
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right column: 2x2 vibrant color bento cards matching unified TeachMe language */}
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {contributionActions.map(({ icon: Icon, kicker, title, text, action, cardClass, iconClass, kickerClass, href }) => (
                <article
                  key={title}
                  className={cn(
                    'group flex flex-col justify-between gap-5 rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-7',
                    cardClass,
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105',
                          iconClass,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={cn('text-xs font-semibold', kickerClass)}>
                        {kicker}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold leading-snug text-[#1E2430] sm:text-xl">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1E2430]/80">
                      {text}
                    </p>
                  </div>

                  <div>
                    <a
                      href={href}
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'border-transparent bg-white text-[#1E2430] shadow-sm hover:bg-[#1E2430] hover:text-white',
                      )}
                    >
                      <span>{action}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="contact"
        className="relative scroll-mt-20 overflow-hidden border-t border-border bg-white px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 1200 0 C 1105 180, 910 330, 710 420 C 540 496, 400 545, 340 620"
          mobileViewBox="0 0 400 700"
          mobilePath="M 320 0 C 260 220, 120 440, 95 700"
          strokeOpacity={0.32}
        />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
              Contact
            </p>
            <h2 className="mt-3 max-w-2xl text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
              Une idée pour enrichir Hiboss ?
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pour proposer un cours, suggérer un atelier, poser une question technique ou rejoindre le projet, écrivez directement à l’équipe Hiboss.
            </p>
            <a
              href="mailto:razafimanantsoaamarah@gmail.com"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] underline decoration-[#1D4ED8]/40 underline-offset-4 hover:decoration-[#1D4ED8]"
            >
              <Mail className="h-4 w-4" />
              razafimanantsoaamarah@gmail.com
            </a>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="mailto:razafimanantsoaamarah@gmail.com?subject=Contact%20Hiboss"
                className={cn(buttonVariants({ size: 'lg' }))}
              >
                Écrire à Hiboss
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

          <div className="flex items-end justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFE6DC]/70 via-[#EBF3FF]/80 to-[#D8F5DF]/65 px-6 pt-6 pb-0 sm:px-8 sm:pt-8 sm:pb-0">
            <img
              src={storysetContactImg}
              alt="Illustration d’un élève échangeant par messagerie avec une mentore Hiboss"
              width={1000}
              height={747}
              loading="lazy"
              decoding="async"
              className="block max-h-[50svh] w-auto max-w-full object-contain object-bottom"
            />
          </div>
        </div>
      </section>
    </>
  );
}
