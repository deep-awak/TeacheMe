import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HeartHandshake,
  Mail,
  MessageSquarePlus,
  Minus,
  Plus,
  Send,
  Star,
  UserPlus,
} from 'lucide-react';
import mobileLoginStudentImg from '@/assets/images/mobile_login_student_hero_1797401872188.jpg';
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import mobileMentorSupportImg from '@/assets/images/mobile_mentor_support_real_1797401872329.jpg';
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

const MISSIONS_LIST = [
  {
    title: 'Faciliter l’accès aux cours gratuits',
    text: 'Rendre disponibles gratuitement les leçons essentielles, fiches de révision et quiz interactifs de la 6ème à la Terminale.',
  },
  {
    title: 'Soutenir la préparation BEPC & Bac',
    text: 'Organiser des entraînements ciblés, des annales corrigées et des séances en direct avant chaque examen national.',
  },
  {
    title: 'Valoriser l’entraide entre élèves et mentors',
    text: 'Permettre aux étudiants, enseignants et anciens lycéens d’accompagner les plus jeunes avec bienveillance.',
  },
  {
    title: 'Organiser ses fiches dans Google Drive',
    text: 'Offrir à chaque élève un espace personnel connecté à Google Drive pour ne jamais perdre ses cours et PDF.',
  },
];

const SUPPORT_HIGHLIGHTS = [
  'Offrir un cours en ligne',
  'Partager des annales & fiches',
  'Encourager la réussite scolaire',
];

const TESTIMONIALS = [
  {
    quote:
      '« C’est une plateforme vraiment claire et motivante. J’avais besoin d’aide en mathématiques pour la Terminale, et grâce aux fiches et aux séances d’entraide sur Hiboss, j’ai progressé vite. »',
    name: 'Ravo Rakotonirina',
    role: 'Élève en Terminale S',
  },
  {
    quote:
      '« Pouvoir organiser mes résumés directement dans Google Drive tout en révisant avec mes camarades de classe rend les révisions beaucoup plus simples au quotidien. »',
    name: 'Faly Rasoanaivo',
    role: 'Collégienne en 3ème B',
  },
  {
    quote:
      '« Animer un atelier hebdomadaire sur Hiboss est une vraie satisfaction : on sent l’envie d’apprendre des jeunes et la force du proverbe Fa ny fianarana lova tsara indrindra. »',
    name: 'Nomena Andriantsoa',
    role: 'Mentore bénévole en Sciences',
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
      'En créant un compte via Google, tu peux organiser tes fiches de cours, PDF et notes de révision dans ton espace Drive personnel sans perdre tes documents.',
  },
  {
    question: 'Comment un étudiant, professeur ou parent peut-il contribuer ?',
    answer:
      'Tu peux proposer un atelier ou une rencontre sur la page Événements, ou écrire directement à l’équipe Hiboss pour partager des cours ou devenir mentor bénévole.',
  },
];

export function HomeImpactSections({
  coursesCount = 0,
  onNavigateSection,
  onNavigatePage,
  onOpenAuth,
}: {
  coursesCount?: number;
  onNavigateSection: (section: string) => void;
  onNavigatePage: (page: PublicPage) => void;
  onOpenAuth: (mode: AuthMode) => void;
}) {
  const [openMissionIndex, setOpenMissionIndex] = useState<number>(0);
  const [testimonialIndex, setTestimonialIndex] = useState<number>(0);
  const [faqDrawerOpen, setFaqDrawerOpen] = useState<boolean>(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [askerName, setAskerName] = useState('');
  const [askerEmail, setAskerEmail] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [questionSentHref, setQuestionSentHref] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNotice, setNewsletterNotice] = useState<string | null>(null);

  const activeTestimonial = TESTIMONIALS[testimonialIndex] ?? TESTIMONIALS[0];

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

  const handleSubmitNewsletter = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setNewsletterNotice('Indique une adresse e-mail valide pour recevoir les actualités.');
      return;
    }
    const subject = encodeURIComponent('Inscription aux actualités Hiboss');
    const body = encodeURIComponent(`Bonjour,\n\nJe souhaite recevoir les mises à jour et nouveaux cours Hiboss à : ${cleaned}\n`);
    window.location.href = `mailto:contact@hiboss.mg?subject=${subject}&body=${body}`;
    setNewsletterNotice('Ta messagerie va s’ouvrir pour confirmer ton inscription.');
    setNewsletterEmail('');
  };

  return (
    <>
      {/* 1. Nos Missions Principales — Expandable Bars + Photo with Floating Avatar Badge */}
      <section
        id="about"
        className="relative scroll-mt-20 bg-white px-[clamp(1rem,4vw,3.5rem)] py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          {/* Left column: 4 clean expandable white mission cards */}
          <div className="text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0284C7]">
              Nos missions principales
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.6rem,3.1vw,2.4rem)] font-extrabold leading-tight tracking-tight text-[#0F172A] uppercase">
              Ensemble pour mieux réussir
            </h2>

            <div className="mt-7 space-y-3">
              {MISSIONS_LIST.map((mission, idx) => {
                const isOpen = openMissionIndex === idx;
                return (
                  <div
                    key={mission.title}
                    className="rounded-xl bg-white shadow-[0_8px_26px_-12px_rgba(15,23,42,0.12)] transition-shadow hover:shadow-[0_12px_30px_-12px_rgba(2,132,199,0.2)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenMissionIndex(isOpen ? -1 : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className={cn('text-sm font-bold', isOpen ? 'text-[#0284C7]' : 'text-[#0F172A]')}>
                        {mission.title}
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#475569] transition-transform duration-200',
                          isOpen && 'rotate-180 text-[#0284C7]',
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">
                        {mission.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8">
              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="h-12 rounded-full bg-[#0284C7] px-7 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(2,132,199,0.5)] hover:bg-[#0369A1]"
              >
                <span>Commencer avec nous</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            </div>
          </div>

          {/* Right column: Soft rounded mentor photo + floating bottom avatar badge */}
          <div className="relative mx-auto w-full max-w-[440px]">
            <div className="overflow-hidden rounded-[2rem] bg-[#F0F9FF] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.18)]">
              <img
                src={mobileMentorSupportImg}
                alt="Mentore accompagnant un élève sur ses exercices"
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="aspect-[4/4.2] w-full object-cover"
              />
            </div>

            <div className="mx-auto -mt-8 relative z-10 flex w-fit items-center gap-3.5 rounded-2xl bg-white px-5 py-3.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.2)]">
              <div className="flex -space-x-2" aria-hidden="true">
                <img src={avatarHiboss1Img} alt="" width={48} height={48} referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover ring-2 ring-white" />
                <img src={avatarHiboss3Img} alt="" width={48} height={48} referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover ring-2 ring-white" />
                <img src={avatarHiboss5Img} alt="" width={48} height={48} referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover ring-2 ring-white" />
              </div>
              <div>
                <p className="font-display text-base font-extrabold leading-none text-[#0F172A]">
                  6ème – Tle
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#64748B]">
                  Entraide &amp; Mentors actifs
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Agir avec Hiboss — Centered Spotlight with Floating Emblem & Dual "ou" Buttons */}
      <section
        id="agir"
        className="relative scroll-mt-20 overflow-hidden bg-white px-[clamp(1rem,4vw,3.5rem)] py-16 sm:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,transparent_25%,black_80%)]"
        />

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
          {/* Expressive centered graphic cluster */}
          <div className="relative mb-5 flex items-center justify-center" aria-hidden="true">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0284C7] shadow-sm">
              <HeartHandshake className="h-8 w-8" />
            </span>
            <span className="-ml-3 -mt-6 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-md rotate-6">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="-ml-3 mt-7 flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706] shadow-sm -rotate-6">
              <Award className="h-4 w-4" />
            </span>
          </div>

          <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.75rem]">
            Agir avec Hiboss
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#475569] sm:text-base">
            En partageant tes connaissances ou des supports clairs, tu aides concrètement des collégiens et lycéens à réussir.
          </p>

          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-[#334155] sm:text-sm">
            {SUPPORT_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#0284C7]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="mailto:contact@hiboss.mg?subject=Proposer%20un%20cours%20sur%20Hiboss"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-12 min-w-[210px] rounded-full bg-[#0284C7] px-7 text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(2,132,199,0.5)] hover:bg-[#0369A1]',
              )}
            >
              <BookOpen className="h-4 w-4" />
              <span>Offrir un cours</span>
            </a>

            <span className="px-2 text-xs font-semibold text-[#64748B]">ou</span>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => onNavigatePage('events')}
              className="h-12 min-w-[210px] rounded-full border-[#0284C7] bg-white px-7 text-sm font-semibold text-[#0284C7] hover:bg-[#F0F9FF]"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Voir les événements</span>
            </Button>
          </div>
        </div>
      </section>

      {/* 3. Electric Blue Rounded Banner — Devenir mentor bénévole */}
      <section className="bg-white px-[clamp(1rem,4vw,3.5rem)] py-6 sm:py-8">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0EA5E9] via-[#0284C7] to-[#1E3A8A] px-6 py-14 text-center text-white shadow-[0_26px_60px_-24px_rgba(2,132,199,0.55)] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Devenir mentor bénévole
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/90 sm:text-base">
              Offrir un peu de ton temps pour expliquer un chapitre ou guider un élève a un impact direct sur sa confiance. Rejoins nos mentors pour faire grandir la communauté Hiboss.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-0">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigatePage('actualites')}
                className="h-12 min-w-[190px] rounded-full bg-[#0F172A] px-7 text-sm font-semibold text-white hover:bg-[#1E293B]"
              >
                <GraduationCap className="h-4 w-4" />
                <span>En savoir plus</span>
              </Button>

              <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0F172A] shadow-md sm:-mx-2">
                ou
              </span>

              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="h-12 min-w-[190px] rounded-full bg-white px-7 text-sm font-semibold text-[#0284C7] hover:bg-[#F0F9FF]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Rejoins-nous</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. L'expérience Hiboss Mobile — Tilted Smartphone Mockup over Sky Circle */}
      <section className="bg-white px-[clamp(1rem,4vw,3.5rem)] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="text-left">
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-4xl">
              L’expérience
              <span className="block text-[#0284C7]">Hiboss Mobile</span>
            </h2>
            <div className="mt-4 h-1 w-12 rounded-full bg-[#0284C7]" aria-hidden="true" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#475569] sm:text-base">
              Une interface fluide pensée pour réviser tes fiches, relever des quiz par classe et suivre tes progrès partout, sur smartphone comme sur ordinateur.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="h-12 rounded-xl bg-[#0284C7] px-6 text-sm font-semibold text-white hover:bg-[#0369A1]"
              >
                Créer un compte
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigateSection('catalog')}
                className="h-12 rounded-xl border-[#CBD5E1] bg-white px-6 text-sm font-semibold text-[#0F172A] hover:border-[#0284C7] hover:bg-[#F0F9FF]"
              >
                Catalogue public
              </Button>
            </div>
          </div>

          {/* Right column: Tilted Smartphone over Soft Sky-Blue Circle */}
          <div className="relative flex items-center justify-center py-12">
            <div
              aria-hidden="true"
              className="h-[340px] w-[340px] rounded-full bg-gradient-to-br from-[#BAE6FD]/75 via-[#E0F2FE] to-[#F0F9FF] sm:h-[400px] sm:w-[400px]"
            />

            <div className="absolute aspect-[9/19] w-[220px] -rotate-[12deg] rounded-[2.6rem] bg-[#0F172A] p-2.5 shadow-[0_30px_60px_-20px_rgba(15,23,42,0.45)] sm:w-[238px]">
              <div className="flex h-full flex-col overflow-hidden rounded-[2rem] bg-white">
                {/* Smartphone top speaker / island */}
                <div className="bg-gradient-to-b from-[#E0F2FE] to-white px-4 pt-2.5 pb-3">
                  <div className="mx-auto mb-2.5 h-3.5 w-16 rounded-full bg-[#0F172A]" aria-hidden="true" />
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-extrabold text-[#0F172A]">Hiboss</span>
                    <span className="text-[10px] font-semibold text-[#0284C7]">6ème – Tle</span>
                  </div>
                  <div className="mt-3 overflow-hidden rounded-2xl">
                    <img
                      src={mobileLoginStudentImg}
                      alt="Aperçu de l’application mobile Hiboss"
                      width={400}
                      height={300}
                      referrerPolicy="no-referrer"
                      className="h-36 w-full object-cover object-top"
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between px-4 pb-3 pt-1">
                  <div className="space-y-3">
                    <p className="font-display text-xs font-bold text-[#0F172A]">Tes révisions du jour</p>
                    {[
                      { subject: 'Mathématiques', pct: '84%', width: 'w-[84%]', color: 'bg-[#0284C7]' },
                      { subject: 'Physique-Chimie', pct: '68%', width: 'w-[68%]', color: 'bg-[#F59E0B]' },
                      { subject: 'Quiz BEPC / Bac', pct: '92%', width: 'w-[92%]', color: 'bg-[#10B981]' },
                    ].map((bar) => (
                      <div key={bar.subject} className="space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold text-[#475569]">
                          <span>{bar.subject}</span>
                          <span className="tabular-nums text-[#0F172A]">{bar.pct}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                          <div className={cn('h-full rounded-full', bar.width, bar.color)} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-3">
                    <div className="rounded-xl bg-[#F0F9FF] px-3 py-2 text-left">
                      <p className="text-[10px] font-bold text-[#0284C7]">Session en direct</p>
                      <p className="text-[10px] text-[#475569]">Atelier Maths · 18h30</p>
                    </div>
                    <div className="mx-auto h-1 w-20 rounded-full bg-[#0F172A]/20" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Community Metrics & Scattered Polaroid Testimonials Carousel */}
      <section className="relative overflow-hidden bg-[#F4F8FC] px-[clamp(1rem,4vw,3.5rem)] py-16 sm:py-20">
        {/* Top live summary row */}
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 border-b border-[#DCE8F5] pb-8">
          <p className="max-w-xs font-display text-base font-bold text-[#475569] sm:text-lg">
            <span className="text-[#0F172A]">Ensemble</span> pour l’avenir de chaque élève
          </p>
          <div className="text-center">
            <p className="font-display text-3xl font-extrabold text-[#0F172A] tabular-nums sm:text-4xl">
              {coursesCount > 0 ? `${coursesCount}+` : '6ème – Tle'}
            </p>
            <p className="mt-1 text-xs font-medium text-[#64748B]">
              {coursesCount > 0 ? 'Cours publics disponibles' : 'Cours gratuits & entraide active'}
            </p>
          </div>
          <div className="flex items-center gap-2" aria-hidden="true">
            {TESTIMONIALS.map((t, idx) => (
              <button
                key={t.name}
                type="button"
                onClick={() => setTestimonialIndex(idx)}
                aria-label={`Afficher le témoignage ${idx + 1}`}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  idx === testimonialIndex ? 'w-7 bg-[#0284C7]' : 'w-4 bg-[#CBD5E1]',
                )}
              />
            ))}
          </div>
        </div>

        {/* Scattered floating Polaroid photos + centered testimonial */}
        <div className="relative mx-auto mt-14 max-w-5xl py-6 sm:py-10">
          {/* Left scattered Polaroids */}
          <div aria-hidden="true" className="pointer-events-none hidden lg:block">
            <div className="absolute -top-6 left-2 w-24 -rotate-6 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss1Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>
            <div className="absolute top-1/2 -left-4 w-20 -translate-y-1/2 rotate-6 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss2Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>
            <div className="absolute -bottom-4 left-10 w-24 -rotate-3 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss3Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>

            {/* Right scattered Polaroids */}
            <div className="absolute -top-6 right-2 w-24 rotate-6 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss4Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>
            <div className="absolute top-1/2 -right-4 w-20 -translate-y-1/2 -rotate-6 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss5Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>
            <div className="absolute -bottom-4 right-10 w-24 rotate-3 rounded-xl bg-white p-1.5 shadow-lg">
              <img src={avatarHiboss6Img} alt="" referrerPolicy="no-referrer" className="aspect-square w-full rounded-lg object-cover" />
            </div>
          </div>

          <div className="mx-auto flex max-w-xl items-center justify-between gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => setTestimonialIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
              aria-label="Témoignage précédent"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#475569] shadow-sm transition-colors hover:text-[#0284C7]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-[#F59E0B]" aria-label="Note 5 sur 5">
                {Array.from({ length: 5 }).map((_, starIdx) => (
                  <Star key={starIdx} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#334155] sm:text-base">
                {activeTestimonial.quote}
              </p>
              <p className="mt-5 font-display text-sm font-bold text-[#0F172A]">
                {activeTestimonial.name}
              </p>
              <p className="text-xs font-medium text-[#64748B]">
                {activeTestimonial.role}
              </p>
              <svg
                aria-hidden="true"
                viewBox="0 0 80 12"
                className="mx-auto mt-3 h-3 w-16 text-[#0284C7]"
                fill="none"
              >
                <path
                  d="M2 7C10 2 18 11 26 6C34 1 42 11 50 6C58 1 66 11 78 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <button
              type="button"
              onClick={() => setTestimonialIndex((prev) => (prev + 1) % TESTIMONIALS.length)}
              aria-label="Témoignage suivant"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#475569] shadow-sm transition-colors hover:text-[#0284C7]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Dark Photo-Backed "Vous avez des questions ?" Banner + Interactive FAQ Drawer */}
      <section
        id="contact"
        className="relative scroll-mt-20 bg-[#F4F8FC] px-[clamp(1rem,4vw,3.5rem)] pb-14 pt-2"
      >
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[1.75rem] bg-[#0F172A] px-6 py-10 text-white shadow-[0_24px_60px_-24px_rgba(15,23,42,0.55)] sm:px-10 sm:py-12">
          <img
            src={mobileEventsWorkshopImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/80 to-[#0284C7]/45"
          />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-lg text-left">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Vous avez des questions ?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                Consulte les réponses rapides ou écris directement à l’équipe et aux mentors Hiboss.
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              aria-expanded={faqDrawerOpen}
              onClick={() => setFaqDrawerOpen((prev) => !prev)}
              className="h-12 shrink-0 rounded-full bg-[#0284C7] px-7 text-sm font-semibold text-white shadow-lg hover:bg-[#0EA5E9]"
            >
              <span>{faqDrawerOpen ? 'Masquer l’aide' : 'Nous contacter'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Expandable Interactive FAQ & Question Drawer */}
        {faqDrawerOpen && (
          <div className="mx-auto mt-6 grid max-w-5xl gap-8 rounded-3xl bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.16)] sm:p-8 lg:grid-cols-12">
            <div className="divide-y divide-[#DCE8F5] lg:col-span-7">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-[#0F172A] hover:text-[#0284C7]"
                    >
                      <span className={isOpen ? 'text-[#0284C7]' : undefined}>{item.question}</span>
                      {isOpen ? (
                        <Minus className="h-4 w-4 shrink-0 text-[#0284C7]" />
                      ) : (
                        <Plus className="h-4 w-4 shrink-0 text-[#64748B]" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pb-4 pr-6 text-sm leading-relaxed text-[#475569]">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSubmitQuestion} className="space-y-3.5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="h-4 w-4 text-[#0284C7]" />
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Poser une question
                </h3>
              </div>

              <div className="space-y-1">
                <Label htmlFor="faq-asker-name" className="text-xs font-semibold text-[#0F172A]">
                  Prénom ou classe (optionnel)
                </Label>
                <Input
                  id="faq-asker-name"
                  type="text"
                  value={askerName}
                  onChange={(event) => setAskerName(event.target.value)}
                  placeholder="Ex : Ravo · 2nde C"
                  className="rounded-xl border-[#DCE8F5] bg-[#F7FBFF]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="faq-asker-email" className="text-xs font-semibold text-[#0F172A]">
                  Ton e-mail (optionnel)
                </Label>
                <Input
                  id="faq-asker-email"
                  type="email"
                  value={askerEmail}
                  onChange={(event) => setAskerEmail(event.target.value)}
                  placeholder="exemple@email.com"
                  className="rounded-xl border-[#DCE8F5] bg-[#F7FBFF]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="faq-question-text" className="text-xs font-semibold text-[#0F172A]">
                  Ta question
                </Label>
                <Textarea
                  id="faq-question-text"
                  rows={3}
                  required
                  value={questionText}
                  onChange={(event) => setQuestionText(event.target.value)}
                  placeholder="Écris ta question..."
                  className="rounded-xl border-[#DCE8F5] bg-[#F7FBFF]"
                />
              </div>

              {questionError && <FeedbackAlert tone="error">{questionError}</FeedbackAlert>}
              {questionSentHref && (
                <FeedbackAlert tone="success">
                  Ta messagerie va s’ouvrir pour envoyer ta question.{' '}
                  <a href={questionSentHref} className="font-semibold underline">
                    Cliquer ici si rien ne s’ouvre
                  </a>
                  .
                </FeedbackAlert>
              )}

              <Button type="submit" className="w-full rounded-full bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1]">
                <Send className="h-4 w-4" />
                <span>Envoyer ma question</span>
              </Button>
            </form>
          </div>
        )}
      </section>

      {/* 7. Pre-Footer Newsletter Band ("Reste informé des mises à jour et nouveaux cours") */}
      <section className="relative overflow-hidden bg-white px-[clamp(1rem,4vw,3.5rem)] py-14 sm:py-16">
        {/* Subtle decorative pastel angled shapes left & right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -left-16 hidden h-40 w-56 -translate-y-1/2 -rotate-12 rounded-3xl bg-[#E0F2FE]/60 lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -right-16 hidden h-40 w-56 -translate-y-1/2 rotate-12 rounded-3xl bg-[#E0F2FE]/60 lg:block"
        />

        <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0284C7]">
            <Mail className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-bold leading-snug text-[#0F172A] sm:text-3xl">
            Reste informé des derniers cours et nouveautés
          </h2>

          <form
            onSubmit={handleSubmitNewsletter}
            className="mt-6 flex w-full max-w-md items-center gap-2 rounded-full bg-[#F8FAFC] p-1.5 shadow-[0_6px_22px_-12px_rgba(15,23,42,0.16)]"
          >
            <label htmlFor="home-newsletter-email" className="sr-only">
              Votre adresse email
            </label>
            <Input
              id="home-newsletter-email"
              type="email"
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              placeholder="Votre adresse email"
              className="h-10 flex-1 border-0 bg-transparent px-4 text-sm text-[#0F172A] shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              className="h-10 shrink-0 rounded-full bg-[#0284C7] px-6 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#0369A1]"
            >
              S’abonner
            </Button>
          </form>

          {newsletterNotice && (
            <p className="mt-3 text-xs font-medium text-[#0284C7]">{newsletterNotice}</p>
          )}
        </div>
      </section>
    </>
  );
}
