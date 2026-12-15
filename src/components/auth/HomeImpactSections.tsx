import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  MessageSquarePlus,
  Minus,
  Newspaper,
  Plus,
  Send,
} from 'lucide-react';
import featureLiveCollabImg from '@/assets/images/feature_live_collab_1797327543538.jpg';
import featureCommunityAwardsImg from '@/assets/images/feature_community_awards_1797327544449.jpg';
import faqRelaxedStudentImg from '@/assets/images/faq_relaxed_student_chair_1797334648669.jpg';
import avatarHiboss1Img from '@/assets/images/avatar_hiboss_1_1797335686851.jpg';
import avatarHiboss2Img from '@/assets/images/avatar_hiboss_2_1797335687295.jpg';
import avatarHiboss3Img from '@/assets/images/avatar_hiboss_3_1797335688578.jpg';
import avatarHiboss4Img from '@/assets/images/avatar_hiboss_4_1797335687326.jpg';
import avatarHiboss5Img from '@/assets/images/avatar_hiboss_5_1797335687974.jpg';
import avatarHiboss6Img from '@/assets/images/avatar_hiboss_6_1797335689580.jpg';
import {
  Button,
  FeedbackAlert,
  Input,
  Label,
  Textarea,
  buttonVariants,
} from '@/components/ui';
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
    href: 'mailto:contact@hiboss.mg?subject=Proposer%20un%20cours%20sur%20Hiboss',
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
    href: 'mailto:contact@hiboss.mg?subject=Collaboration%20Hiboss',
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
    href: 'mailto:contact@hiboss.mg?subject=Devenir%20mentor%20sur%20Hiboss',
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
    href: 'mailto:contact@hiboss.mg?subject=Accompagnement%20scolaire%20Hiboss',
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
  const [faqImgError, setFaqImgError] = useState(false);
  const [askFormOpen, setAskFormOpen] = useState(false);
  const [askerName, setAskerName] = useState('');
  const [askerEmail, setAskerEmail] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [questionSentHref, setQuestionSentHref] = useState<string | null>(null);

  const handleSubmitQuestion = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedQuestion = questionText.trim();
    const cleanedName = askerName.trim();
    const cleanedEmail = askerEmail.trim();

    if (cleanedQuestion.length < 8) {
      setQuestionError('Précise ta question en quelques mots (au moins 8 caractères).');
      return;
    }
    if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setQuestionError('Vérifie le format de ton adresse e-mail.');
      return;
    }

    setQuestionError(null);
    const subject = encodeURIComponent(
      cleanedName ? `Question Hiboss de ${cleanedName}` : 'Question pour l’équipe Hiboss',
    );
    const bodyLines = [
      'Bonjour l’équipe Hiboss,',
      '',
      'Voici ma question :',
      cleanedQuestion,
      '',
      cleanedName ? `Nom / Classe : ${cleanedName}` : '',
      cleanedEmail ? `Email de réponse : ${cleanedEmail}` : '',
    ].filter(Boolean);
    const href = `mailto:contact@hiboss.mg?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
    setQuestionSentHref(href);
    window.location.href = href;
    setQuestionText('');
    setAskerName('');
    setAskerEmail('');
  };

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
                    href="mailto:contact@hiboss.mg?subject=Agir%20avec%20Hiboss"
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
      <section aria-label="Questions fréquentes" className="bg-white px-4 pt-16 pb-12 sm:px-8 sm:pt-20 sm:pb-14 lg:px-10 lg:pt-24 lg:pb-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div className="text-left lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7]">
              Encore des questions ?
            </p>
            <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.18] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.4rem]">
              Reste serein, on est toujours là pour toi.
            </h2>

            <div className="mt-6 w-full max-w-[380px] sm:mt-8 sm:max-w-[440px] lg:max-w-[480px]">
              {faqImgError ? (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-3xl border border-[#DCE8F5] bg-[#F7FBFF] p-6 text-center">
                  <HelpCircle className="h-9 w-9 text-[#0284C7]" />
                  <p className="font-display text-sm font-semibold text-[#0F172A]">
                    Tout savoir sur Hiboss
                  </p>
                </div>
              ) : (
                <img
                  src={faqRelaxedStudentImg}
                  alt="Illustration éditoriale minimaliste d’un élève détendu dans un fauteuil"
                  width={653}
                  height={644}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFaqImgError(true)}
                  className="block h-auto w-full object-contain mix-blend-multiply select-none"
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-[#E2ECF5] border-b border-[#E2ECF5]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left transition-colors hover:text-[#0284C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] sm:py-6"
                    >
                      <span
                        className={cn(
                          'font-display text-[15px] font-semibold leading-snug sm:text-base',
                          isOpen ? 'text-[#0284C7]' : 'text-[#0F172A]',
                        )}
                      >
                        {item.question}
                      </span>
                      <span className="shrink-0" aria-hidden="true">
                        {isOpen ? (
                          <Minus className="h-4 w-4 text-[#0284C7]" />
                        ) : (
                          <Plus className="h-4 w-4 text-[#475569]" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="pb-6 pr-8 text-sm leading-[1.75] text-[#475569]">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#475569]">
                Tu n’as pas trouvé ta réponse ? Pose ta question directement à l’équipe Hiboss.
              </p>
              <Button
                type="button"
                variant={askFormOpen ? 'outline' : 'default'}
                onClick={() => {
                  setAskFormOpen((prev) => !prev);
                  setQuestionError(null);
                }}
                aria-expanded={askFormOpen}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-xl font-semibold',
                  askFormOpen
                    ? 'border-[#BAE6FD] bg-white text-[#0F172A] hover:border-[#0284C7] hover:bg-[#F0F9FF]'
                    : 'bg-[#0284C7] text-white hover:bg-[#0369A1]',
                )}
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>{askFormOpen ? 'Fermer le formulaire' : 'Poser une question'}</span>
              </Button>
            </div>

            {askFormOpen && (
              <form
                onSubmit={handleSubmitQuestion}
                className="mt-5 space-y-4 rounded-2xl border border-[#DCE8F5] bg-[#F7FBFF] p-5 sm:p-6"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="faq-asker-name" className="text-xs font-semibold text-[#0F172A]">
                      Prénom ou classe (optionnel)
                    </Label>
                    <Input
                      id="faq-asker-name"
                      type="text"
                      value={askerName}
                      onChange={(event) => setAskerName(event.target.value)}
                      placeholder="Ex : Ravo · 2nde C"
                      className="rounded-xl border-[#DCE8F5] bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="faq-asker-email" className="text-xs font-semibold text-[#0F172A]">
                      Ton e-mail (optionnel)
                    </Label>
                    <Input
                      id="faq-asker-email"
                      type="email"
                      value={askerEmail}
                      onChange={(event) => setAskerEmail(event.target.value)}
                      placeholder="exemple@email.com"
                      className="rounded-xl border-[#DCE8F5] bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="faq-question-text" className="text-xs font-semibold text-[#0F172A]">
                    Ta question
                  </Label>
                  <Textarea
                    id="faq-question-text"
                    rows={3}
                    required
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                    placeholder="Écris ta question sur les cours, l’inscription ou le mentorat..."
                    className="rounded-xl border-[#DCE8F5] bg-white"
                  />
                </div>

                {questionError && (
                  <FeedbackAlert tone="error">{questionError}</FeedbackAlert>
                )}

                {questionSentHref && (
                  <FeedbackAlert tone="success">
                    Ta messagerie va s’ouvrir pour envoyer ta question à l’équipe Hiboss.{' '}
                    <a
                      href={questionSentHref}
                      className="font-semibold underline underline-offset-2"
                    >
                      Cliquer ici si rien ne s’ouvre
                    </a>
                    .
                  </FeedbackAlert>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAskFormOpen(false);
                      setQuestionError(null);
                    }}
                    className="rounded-xl border-[#CBD5E1] bg-white text-[#0F172A]"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    className="rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1]"
                  >
                    <Send className="h-4 w-4" />
                    <span>Envoyer ma question</span>
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 5. Contact & Final Community CTA Banner */}
      <section
        id="contact"
        className="relative scroll-mt-20 bg-white px-4 pt-6 pb-16 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24"
      >
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#E2ECF5] bg-[#F4F8FC] px-6 py-14 sm:px-12 sm:py-16 lg:py-20">
          {/* Desktop floating portrait avatars around the centered CTA */}
          <div aria-hidden="true" className="pointer-events-none hidden md:block">
            <img
              src={avatarHiboss1Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute top-10 left-[4%] h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-sm lg:left-[5%] lg:h-14 lg:w-14"
            />
            <img
              src={avatarHiboss2Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute top-5 left-[15%] h-14 w-14 rounded-full object-cover ring-2 ring-white shadow-sm lg:left-[18%] lg:h-16 lg:w-16"
            />
            <img
              src={avatarHiboss3Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute bottom-8 left-[9%] h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-sm lg:left-[12%] lg:h-14 lg:w-14"
            />

            <img
              src={avatarHiboss4Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute top-5 right-[15%] h-14 w-14 rounded-full object-cover ring-2 ring-white shadow-sm lg:right-[18%] lg:h-16 lg:w-16"
            />
            <img
              src={avatarHiboss5Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute top-1/2 right-[4%] h-11 w-11 -translate-y-1/2 rounded-full object-cover ring-2 ring-white shadow-sm lg:right-[5%] lg:h-12 lg:w-12"
            />
            <img
              src={avatarHiboss6Img}
              alt=""
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute right-[11%] bottom-8 h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-sm lg:right-[14%] lg:h-14 lg:w-14"
            />
          </div>

          <div className="relative z-10 mx-auto max-w-md text-center lg:max-w-lg">
            {/* Mobile compact avatar strip */}
            <div className="mb-6 flex items-center justify-center -space-x-2.5 md:hidden" aria-hidden="true">
              {[
                avatarHiboss1Img,
                avatarHiboss2Img,
                avatarHiboss3Img,
                avatarHiboss4Img,
                avatarHiboss5Img,
                avatarHiboss6Img,
              ].map((src, index) => (
                <img
                  key={index}
                  src={src}
                  alt=""
                  width={128}
                  height={128}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white shadow-xs"
                />
              ))}
            </div>

            <h2 className="text-balance font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.35rem]">
              Prêt à commencer ?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#475569] sm:text-base">
              Rejoins gratuitement des élèves et mentors de la 6ème à la Terminale pour réviser tes cours, partager tes fiches et progresser ensemble.
            </p>
            <div className="mt-7 flex justify-center">
              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="min-h-11 rounded-xl bg-[#0F172A] px-7 text-sm font-semibold text-white hover:bg-[#0284C7]"
              >
                <span>Rejoindre Hiboss</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
