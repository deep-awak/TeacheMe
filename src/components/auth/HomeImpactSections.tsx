import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  HeartHandshake,
  Mail,
  Newspaper,
  UsersRound,
} from 'lucide-react';
import featureLiveCollabImg from '@/assets/images/feature_live_collab_1797327543538.jpg';
import featureCommunityAwardsImg from '@/assets/images/feature_community_awards_1797327544449.jpg';
import featureMentorContactImg from '@/assets/images/feature_mentor_contact_1797327544043.jpg';
import { Button, buttonVariants } from '@/components/ui';
import { cn } from 'cn';
import type { AuthMode, PublicPage } from '@/types/navigation';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';

const CONTRIBUTION_ACTIONS = [
  {
    icon: BookOpen,
    kicker: 'Partage de savoir',
    title: 'Offrir un cours en ligne',
    text: 'Publie une leçon ou une fiche claire pour aider les collégiens et lycéens.',
    action: 'Proposer un cours',
    cardClass: 'bg-[#E0F2FE]/80 border border-[#BAE6FD] text-[#0F172A]',
    iconClass: 'bg-[#0284C7] text-white',
    kickerClass: 'text-[#0369A1]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Proposer%20un%20cours%20sur%20Hiboss',
  },
  {
    icon: Award,
    kicker: 'Ressources & prix',
    title: 'Soutenir les parcours',
    text: 'Contribue avec des annales, du matériel ou des défis pour motiver chaque progrès.',
    action: 'Collaborer',
    cardClass: 'bg-[#FEF3C7] border border-[#FDE68A] text-[#0F172A]',
    iconClass: 'bg-[#F59E0B] text-[#0F172A]',
    kickerClass: 'text-[#92400E]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Collaboration%20Hiboss',
  },
  {
    icon: GraduationCap,
    kicker: 'Mentorat bénévole',
    title: 'Devenir mentor bénévole',
    text: 'Anime un atelier hebdomadaire ou aide un élève à préparer ses examens en direct.',
    action: 'Rejoindre',
    cardClass: 'bg-white border border-[#DCE8F5] text-[#0F172A]',
    iconClass: 'bg-[#0F172A] text-[#38BDF8]',
    kickerClass: 'text-[#0F172A]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Devenir%20mentor%20sur%20Hiboss',
  },
  {
    icon: HeartHandshake,
    kicker: 'Entraide scolaire',
    title: 'Accompagner un élève',
    text: 'Redonne confiance par des séances de révision guidées de la 6ème à la Terminale.',
    action: 'Contacter',
    cardClass: 'bg-[#CCFBF1]/70 border border-[#99F6E4] text-[#0F172A]',
    iconClass: 'bg-[#0D9488] text-white',
    kickerClass: 'text-[#0F766E]',
    href: 'mailto:razafimanantsoaamarah@gmail.com?subject=Accompagnement%20scolaire%20Hiboss',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Est-ce que Hiboss est gratuit pour les élèves de la 6ème à la Terminale ?',
    answer:
      'Oui. L’accès aux cours publics, à l’inscription par classe, aux défis hebdomadaires et aux sessions d’entraide communautaires est entièrement gratuit.',
  },
  {
    question: 'Que signifie « Andao hiboss ee! » ?',
    answer:
      'En malagasy familier, « boss » signifie réviser ou aller étudier à l’école. « Andao hiboss ee! » est notre cri de ralliement positif pour étudier ensemble avec fierté, fidèle au proverbe « Fa ny fianarana lova tsara indrindra ».',
  },
  {
    question: 'Comment fonctionne la bibliothèque personnelle avec Google Drive ?',
    answer:
      'En créant un compte via Google, tu peux organiser tes fiches de cours, PDF et notes de révision dans ton espace Drive personnel sans perdre tes documents, et choisir ce que tu partages avec ta classe.',
  },
  {
    question: 'Comment un étudiant, professeur ou parent peut-il contribuer ?',
    answer:
      'Tu peux proposer un atelier ou une rencontre sur la page Événements, ou écrire directement à l’équipe Hiboss pour partager des cours, devenir mentor bénévole ou soutenir des élèves.',
  },
];

function ShowcaseImage({
  src,
  alt,
  gradientClass,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  gradientClass: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        'flex items-center justify-center overflow-hidden rounded-3xl p-4 sm:p-7',
        gradientClass,
      )}
    >
      {failed ? (
        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl bg-white/85 p-6 text-center">
          <GraduationCap className="h-10 w-10 text-[#0284C7]" />
          <p className="font-display text-base font-bold text-[#0F172A]">{fallbackTitle}</p>
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-2xl bg-white p-2 shadow-sm sm:p-3">
          <img
            src={src}
            alt={alt}
            width={1200}
            height={900}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="mx-auto block h-auto max-h-[44svh] w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

export function HomeImpactSections({
  onNavigateSection,
  onNavigatePage,
  onOpenAuth,
}: {
  onNavigateSection: (section: string) => void;
  onNavigatePage: (page: PublicPage) => void;
  onOpenAuth: (mode: AuthMode) => void;
}) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  return (
    <>
      {/* 1. Événements & Rencontres en direct */}
      <section
        id="evenements"
        className="relative scroll-mt-20 overflow-hidden bg-[#F7FBFF] px-4 py-14 sm:px-8 sm:py-16 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-20"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 220 0 C 275 130, 520 105, 740 225 C 960 345, 1170 430, 1220 620"
          exitPercentDesktop={84.72}
          strokeColor="#0EA5E9"
          strokeOpacity={0.24}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0369A1]">
                Rencontres &amp; défis en direct
              </p>
              <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.6rem]">
                Le savoir se vit{' '}
                <span className="text-[#0284C7]">en équipe</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#475569] sm:text-base">
                Salons d’orientation, ateliers de méthodologie, préparation au BEPC et au Bac : connecte-toi en direct pour poser tes questions et t’inspirer des meilleurs parcours.
              </p>
              <p className="mt-3 text-xs font-semibold text-[#D97706]">
                Salons étudiants · Défis inter-classes · Mentorat en direct
              </p>
              <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => onNavigateSection('evenements')}
                  className="min-h-12 w-full rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1] sm:w-auto"
                >
                  Voir tous les événements
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigateSection('evenements')}
                  className="min-h-12 w-full rounded-xl border-[#BAE6FD] bg-white font-semibold text-[#0F172A] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] hover:text-[#0369A1] sm:w-auto"
                >
                  Proposer une rencontre
                  <CalendarDays className="h-4 w-4 text-[#0EA5E9]" />
                </Button>
              </div>
            </div>

            <ShowcaseImage
              src={featureLiveCollabImg}
              alt="Collégiens et lycéens collaborant joyeusement autour d'un ordinateur portable, de graphiques et d'expériences de chimie"
              gradientClass="bg-gradient-to-br from-[#BAE6FD] via-[#E0F2FE] to-[#FEF3C7]"
              fallbackTitle="Collaboration et ateliers en direct"
            />
          </div>
        </div>
      </section>

      {/* 2. À propos & Culture Hiboss */}
      <section
        id="about"
        className="relative scroll-mt-20 overflow-hidden bg-white px-4 py-14 sm:px-8 sm:py-16 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-20"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 1220 0 C 1140 165, 860 190, 675 315 C 485 445, 305 495, 240 620"
          exitPercentDesktop={16.67}
          strokeColor="#0EA5E9"
          strokeOpacity={0.24}
        />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="order-2 lg:order-1">
            <ShowcaseImage
              src={featureCommunityAwardsImg}
              alt="Lycéens célébrant leurs réussites scolaires avec un trophée doré et des livres"
              gradientClass="bg-gradient-to-br from-[#FEF3C7] via-[#E0F2FE] to-[#CCFBF1]"
              fallbackTitle="Réussite scolaire collective"
            />
          </div>

          <div className="order-1 text-left lg:order-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
              Notre mission
            </p>
            <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.6rem]">
              Une communauté qui rend la révision{' '}
              <span className="text-[#0284C7]">motivante</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#475569] sm:text-base">
              Hiboss s’inspire du cri d’encouragement malagasy « Andao hiboss ee! » pour donner à chaque collégien et lycéen envie d’ouvrir ses cahiers, de poser ses questions sans crainte et de progresser avec ses pairs.
            </p>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#334155] sm:text-base">
              <strong className="font-semibold text-[#0F172A]">
                Fa ny fianarana lova tsara indrindra :
              </strong>{' '}
              l’éducation est le plus bel héritage et la source de savoir incontestable que personne ne peut nous retirer.
            </p>
            <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection('fonctionnement')}
                className="min-h-12 w-full rounded-xl bg-[#0F172A] font-semibold text-white hover:bg-[#0284C7] sm:w-auto"
              >
                Voir comment ça marche
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigatePage('actualites')}
                className="min-h-12 w-full rounded-xl border-[#BAE6FD] bg-white font-semibold text-[#0F172A] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] hover:text-[#0369A1] sm:w-auto"
              >
                Actualités Hiboss
                <Newspaper className="h-4 w-4 text-[#0EA5E9]" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Agir avec Hiboss (Bento Actions) */}
      <section
        id="agir"
        className="relative scroll-mt-20 overflow-hidden bg-[#F7FBFF] px-4 py-14 sm:px-8 sm:py-16 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-20"
      >
        <SectionRoadPath
          desktopViewBox="0 0 1440 620"
          desktopPath="M 240 0 C 440 115, 860 40, 1110 120 C 1270 172, 1345 390, 1200 620"
          exitPercentDesktop={83.33}
          strokeColor="#0EA5E9"
          strokeOpacity={0.24}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-stretch lg:gap-10">
            <div className="flex flex-col justify-between gap-6 text-left">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0369A1]">
                  Agir avec Hiboss
                </p>
                <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.55rem]">
                  Tes connaissances peuvent{' '}
                  <span className="text-[#0284C7]">inspirer une classe</span>
                </h2>
                <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-[#475569] sm:text-base">
                  Enseignants, étudiants, anciens lycéens ou partenaires : partagez des cours, des conseils d’orientation ou du mentorat pour soutenir les jeunes de la 6ème à la Terminale.
                </p>
              </div>

              <div className="flex flex-col justify-between gap-6 rounded-3xl bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#0369A1] p-6 text-white shadow-[0_24px_48px_-24px_rgba(14,165,233,0.52)] sm:p-7">
                <div>
                  <p className="text-xs font-semibold text-[#FEF08A]">
                    Communauté bénévole
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug sm:text-2xl">
                    Chaque coup de pouce donne de l’élan aux élèves.
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/95">
                    Un résumé d’histoire, un corrigé de mathématiques ou une heure d’atelier en ligne aide un jeune à reprendre confiance avant les examens.
                  </p>
                </div>
                <div>
                  <a
                    href="mailto:razafimanantsoaamarah@gmail.com?subject=Agir%20avec%20Hiboss"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'lg' }),
                      'min-h-11 w-full rounded-xl border-transparent bg-[#FACC15] font-semibold text-[#0F172A] hover:bg-white hover:text-[#0F172A] sm:w-auto',
                    )}
                  >
                    Participer maintenant
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {CONTRIBUTION_ACTIONS.map(({ icon: Icon, kicker, title, text, action, cardClass, iconClass, kickerClass, href }) => (
                <article
                  key={title}
                  className={cn(
                    'group flex flex-col justify-between gap-5 rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-1 sm:p-6',
                    cardClass,
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105',
                          iconClass,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={cn('text-xs font-semibold', kickerClass)}>
                        {kicker}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold leading-snug text-[#0F172A] sm:text-xl">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                      {text}
                    </p>
                  </div>

                  <div>
                    <a
                      href={href}
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'min-h-10 rounded-xl border-[#CBD5E1] bg-white font-semibold text-[#0F172A] shadow-xs hover:border-[#0284C7] hover:bg-[#0284C7] hover:text-white',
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

      {/* 4. Questions fréquentes */}
      <section aria-label="Questions fréquentes" className="bg-white px-4 py-14 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-start lg:gap-12">
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
              Questions fréquentes
            </p>
            <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl">
              Tout savoir sur{' '}
              <span className="text-[#0284C7]">Hiboss</span>
            </h2>
            <p className="mt-3.5 text-sm leading-relaxed text-[#475569] sm:text-base">
              Des réponses rapides pour les collégiens, lycéens, parents et mentors bénévoles.
            </p>
            <div className="mt-6">
              <Button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-11 w-full rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1] sm:w-auto"
              >
                Créer mon compte gratuit
                <UsersRound className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className={cn(
                    'rounded-2xl border transition-colors',
                    isOpen ? 'border-[#7DD3FC] bg-[#F0F9FF]' : 'border-[#DCE8F5] bg-white',
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-[#0F172A] sm:text-base"
                  >
                    <span>{item.question}</span>
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                        isOpen ? 'bg-[#0284C7] text-white' : 'bg-[#FEF3C7] text-[#B45309]',
                      )}
                    >
                      <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen ? 'rotate-180' : '')} />
                    </span>
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-5 text-sm leading-relaxed text-[#475569]">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Contact & Final Community Banner */}
      <section
        id="contact"
        className="relative scroll-mt-20 overflow-hidden bg-[#F7FBFF] px-4 py-14 sm:px-8 sm:py-16 lg:px-10 lg:py-20"
      >
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#DCE8F5] bg-white p-6 shadow-[0_28px_65px_-30px_rgba(14,165,233,0.2)] sm:p-10 lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12">
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0369A1]">
                Contact &amp; suggestions
              </p>
              <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.55rem]">
                Une idée pour enrichir{' '}
                <span className="text-[#0284C7]">Hiboss</span> ?
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#475569] sm:text-base">
                Pour proposer un cours, organiser un défi entre classes ou rejoindre l’équipe de mentors, écris-nous directement.
              </p>
              <a
                href="mailto:razafimanantsoaamarah@gmail.com"
                className="mt-4 inline-flex items-center gap-2 break-all text-sm font-semibold text-[#0284C7] underline decoration-[#0EA5E9]/40 underline-offset-4 hover:decoration-[#0284C7]"
              >
                <Mail className="h-4 w-4 shrink-0" />
                razafimanantsoaamarah@gmail.com
              </a>

              <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                <a
                  href="mailto:razafimanantsoaamarah@gmail.com?subject=Contact%20Hiboss"
                  className={cn(
                    buttonVariants({ size: 'lg' }),
                    'min-h-12 w-full rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1] sm:w-auto',
                  )}
                >
                  Écrire à Hiboss
                  <Mail className="h-4 w-4" />
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigatePage('actualites')}
                  className="min-h-12 w-full rounded-xl border-[#BAE6FD] bg-white font-semibold text-[#0F172A] hover:border-[#F59E0B] hover:bg-[#FFFBEB] sm:w-auto"
                >
                  Lire les actualités
                  <Newspaper className="h-4 w-4 text-[#D97706]" />
                </Button>
              </div>
            </div>

            <ShowcaseImage
              src={featureMentorContactImg}
              alt="Un mentor et un lycéen échangeant autour d'une tablette avec des bulles de discussion colorées"
              gradientClass="bg-gradient-to-br from-[#E0F2FE] via-[#FEF3C7] to-[#CCFBF1]"
              fallbackTitle="Équipe & Mentors Hiboss"
            />
          </div>
        </div>
      </section>
    </>
  );
}
