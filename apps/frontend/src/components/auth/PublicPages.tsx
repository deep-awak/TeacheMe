import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FlaskConical,
  GraduationCap,
  HeartHandshake,
  Heart,
  Mail,
  Menu,
  PieChart,
  Play,
  UsersRound,
  Video,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BrandMark } from '../ui/BrandMark';
import { SiteFooter } from '../layout/SiteFooter';
import { CourseCatalogPage } from '../../features/courses/CourseCatalogPage';
import { CoursePlayerPage } from '../../features/courses/CoursePlayerPage';
import { EventsPage } from '../../features/events/EventsPage';
import type { Course, CreateEventProposalInput, SchoolClass } from '../../shared/schemas';

export type AuthMode = 'login' | 'register' | 'verify' | 'resend';
export type PublicPage = 'home' | 'conditions' | 'regles' | 'catalog' | 'course' | 'events';

type PublicPagesProps = {
  page: PublicPage;
  courseId: string | null;
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
  onOpenCourse: (courseId: string) => void;
  onSubmitEventProposal: (input: CreateEventProposalInput) => Promise<void>;
  onOpenAuth: (mode: AuthMode) => void;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
  onRefreshClasses: () => void;
  publicCourses: Course[];
  publicCoursesLoading: boolean;
  publicCoursesError: string | null;
  onRefreshPublicCourses: () => void;
};

type SiteNavigationProps = Pick<
  PublicPagesProps,
  'onNavigatePage' | 'onNavigateSection' | 'onOpenAuth'
>;

const contributionActions = [
  {
    icon: BookOpen,
    title: 'Offrir un cours en ligne',
    text: 'Partagez votre savoir à distance et aidez les élèves à progresser dans une matière.',
    action: 'Proposer un cours',
    href: 'https://eds-madagascar.org/contact/',
  },
  {
    icon: Award,
    title: 'Financer une certification',
    text: 'Entreprises et fondations peuvent aider les jeunes à accéder à des formations et certifications.',
    action: 'Proposer un partenariat',
    href: 'https://eds-madagascar.org/agir-avec-eds/#titre-5',
  },
  {
    icon: GraduationCap,
    title: 'Devenir formateur bénévole',
    text: 'Mettez vos compétences au service de cours, d’ateliers ou d’un accompagnement à distance.',
    action: 'Rejoindre les bénévoles',
    href: 'https://eds-madagascar.org/agir-avec-eds/#titre-4',
  },
  {
    icon: HeartHandshake,
    title: 'Accompagner un enfant',
    text: 'Soutenez son parcours et contribuez à lui ouvrir des perspectives pour l’avenir.',
    action: 'Découvrir le parrainage',
    href: 'https://eds-madagascar.org/agir-avec-eds/#titre-1',
  },
];

function SiteHeader({ onNavigatePage, onNavigateSection, onOpenAuth }: SiteNavigationProps) {
  const [programMenuOpen, setProgramMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!programMenuOpen && !mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProgramMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [programMenuOpen, mobileMenuOpen]);

  const navigateToSection = (section: string) => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigateSection(section);
  };

  const navigateHome = () => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage('home');
  };

  const navigateEvents = () => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage('events');
  };

  const openAuth = (mode: AuthMode) => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenAuth(mode);
  };

  const programLinks = [
    {
      icon: GraduationCap,
      eyebrow: 'Études supérieures',
      title: 'Programme universitaire',
      text: 'Découvrez les cours et ressources pour préparer votre parcours universitaire.',
      section: 'catalog',
    },
    {
      icon: BookOpen,
      eyebrow: 'Du primaire au lycée',
      title: 'Enseignement général',
      text: 'Retrouvez les niveaux scolaires et les ressources adaptées à chaque classe.',
      section: 'classes',
    },
    {
      icon: BriefcaseBusiness,
      eyebrow: 'Compétences & avenir',
      title: 'Apprendre un métier',
      text: 'Explorez les possibilités de formation, de certification et de mentorat.',
      section: 'agir',
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E3DD] bg-white">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 sm:px-8 lg:flex-nowrap lg:gap-x-8 lg:px-10 lg:py-0">
        <button
          type="button"
          onClick={navigateHome}
          aria-label="Retour à l’accueil TeachMe"
          className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914]"
        >
          <BrandMark />
        </button>

        <nav aria-label="Navigation principale" className="hidden items-center gap-x-4 lg:flex lg:flex-1 xl:gap-x-6">
          <button type="button" onClick={navigateHome} className="whitespace-nowrap text-sm font-medium text-[#1E2430] hover:text-[#C43914]">
            Accueil
          </button>
          <button
            type="button"
            aria-expanded={programMenuOpen}
            aria-controls="program-menu"
            onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors ${programMenuOpen ? 'text-[#C43914]' : 'text-[#525C6E] hover:text-[#C43914]'}`}
          >
            Programmes
            <ChevronDown className={`h-4 w-4 transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          <button type="button" onClick={navigateEvents} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Événements
          </button>
          <button type="button" onClick={() => navigateToSection('fonctionnement')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Fonctionnement
          </button>
          <button type="button" onClick={() => navigateToSection('about')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            À propos
          </button>
          <button type="button" onClick={() => navigateToSection('agir')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Soutenir
          </button>
          <button type="button" onClick={() => navigateToSection('contact')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Contact
          </button>
        </nav>

        <div className="ml-auto hidden shrink-0 items-center gap-2 border-l border-[#E7E3DD] pl-3 sm:gap-3 sm:pl-5 lg:flex">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="rounded-full px-2 py-2 text-sm font-semibold text-[#1E2430] transition-colors hover:bg-[#F3F1ED] sm:px-3"
          >
            Se connecter
          </button>
          <button
            type="button"
            onClick={() => openAuth('register')}
            className="rounded-full bg-[#C43914] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A82E0E] sm:px-5"
          >
            Créer un compte
          </button>
        </div>
        <button
          type="button"
          aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => {
            setMobileMenuOpen((isOpen) => !isOpen);
            setProgramMenuOpen(false);
          }}
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E3DD] text-[#1E2430] transition hover:border-[#C43914] hover:text-[#C43914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navigation mobile"
          className="absolute left-0 right-0 top-full z-50 max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-[#E7E3DD] bg-white p-5 shadow-[0_24px_70px_-35px_rgba(30,36,48,0.5)] sm:p-6 lg:hidden"
        >
          <div className="mx-auto flex max-w-[1600px] flex-col gap-1">
            <button type="button" onClick={navigateHome} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Accueil
            </button>
            <button
              type="button"
              aria-expanded={programMenuOpen}
              aria-controls="mobile-program-menu"
              onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
              className="flex items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]"
            >
              Programmes
              <ChevronDown className={`h-4 w-4 text-[#C43914] transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {programMenuOpen && (
              <div id="mobile-program-menu" className="mb-2 ml-3 border-l-2 border-[#F3CFC4] pl-3">
                {programLinks.map(({ icon: Icon, title, section }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => navigateToSection(section)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-[#525C6E] hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#C43914]" />
                    {title}
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={navigateEvents} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Événements
            </button>
            <button type="button" onClick={() => navigateToSection('fonctionnement')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Fonctionnement
            </button>
            <button type="button" onClick={() => navigateToSection('about')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              À propos
            </button>
            <button type="button" onClick={() => navigateToSection('agir')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Soutenir
            </button>
            <button type="button" onClick={() => navigateToSection('contact')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Contact
            </button>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E7E3DD] pt-4">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="rounded-full border border-[#E7E3DD] px-4 py-2.5 text-sm font-semibold text-[#1E2430] hover:border-[#C43914] hover:text-[#A82E0E]"
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="rounded-full bg-[#C43914] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A82E0E]"
              >
                Créer un compte
              </button>
            </div>
          </div>
        </nav>
      )}
      {programMenuOpen && (
        <div
          id="program-menu"
          className="absolute left-0 right-0 top-full z-50 hidden w-full border-y border-[#E7E3DD] bg-white px-5 py-8 shadow-[0_24px_70px_-35px_rgba(30,36,48,0.5)] sm:px-8 sm:py-10 lg:block lg:px-10 lg:py-12"
        >
          <div className="mx-auto grid max-w-[1600px] gap-7 md:grid-cols-[0.75fr_2.25fr] md:gap-12 xl:gap-20">
            <div className="flex flex-col justify-center border-b border-[#E7E3DD] pb-6 md:border-b-0 md:border-r md:pb-0 md:pr-10 xl:pr-16">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">Apprendre avec TeachMe</p>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#1E2430]">Nos programmes</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">
                Des parcours pour accompagner les élèves et ouvrir de nouvelles perspectives.
              </p>
              <button
                type="button"
                onClick={() => navigateToSection('fonctionnement')}
                className="mt-4 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#A82E0E] underline decoration-[#F3CFC4] underline-offset-4 hover:text-[#7E220B]"
              >
                Comment fonctionne la plateforme
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 xl:gap-8">
              {programLinks.map(({ icon: Icon, eyebrow, title, text, section }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => navigateToSection(section)}
                  className="group rounded-2xl p-4 text-left transition-colors hover:bg-[#FAF9F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] xl:p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2EE] text-[#C43914]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-3 block text-xs font-medium text-[#788296]">{eyebrow}</span>
                  <span className="mt-1 block font-display text-base font-semibold text-[#1E2430] group-hover:text-[#A82E0E]">{title}</span>
                  <span className="mt-2 block text-xs leading-relaxed text-[#525C6E]">{text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {programMenuOpen && (
        <button
          type="button"
          aria-label="Fermer le menu Programmes"
          onClick={() => setProgramMenuOpen(false)}
          className="absolute inset-x-0 top-full z-20 hidden h-[100dvh] cursor-default bg-[#1E2430]/45 lg:block"
        />
      )}
    </header>
  );
}

function OnlineLearningPhoto() {
  return (
    <figure className="relative min-h-[320px] overflow-hidden rounded-[2rem] sm:min-h-[420px]">
      <img
        src="/images/online-collaboration.webp"
        alt="Un groupe partage des ressources sur ordinateur"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <figcaption className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-xl bg-white/95 px-4 py-3 text-sm font-semibold text-[#1E2430] shadow-lg sm:bottom-6 sm:left-6">
        <HeartHandshake className="h-5 w-5 text-[#C43914]" />
        Apprendre ensemble
      </figcaption>
    </figure>
  );
}

function HomePage({
  onNavigatePage,
  onNavigateSection,
  onOpenCourse,
  onOpenAuth,
  classes,
  classesLoading,
  classesError,
  onRefreshClasses,
  publicCourses,
  publicCoursesLoading,
  publicCoursesError,
  onRefreshPublicCourses,
}: Omit<PublicPagesProps, 'page' | 'onSubmitEventProposal'>) {
  const [expandedLevel, setExpandedLevel] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const classGroups = Array.from(
    classes.reduce((groups, schoolClass) => {
      const group = groups.get(schoolClass.niveau) ?? [];
      group.push(schoolClass);
      groups.set(schoolClass.niveau, group);
      return groups;
    }, new Map<string, SchoolClass[]>()),
  );
  const selectedClass = classes.find((schoolClass) => schoolClass.id === selectedClassId);
  const visiblePublicCourses = selectedClassId
    ? publicCourses.filter((course) => course.classeId === selectedClassId)
    : publicCourses;

  return (
    <>
      <SiteHeader
        onNavigatePage={onNavigatePage}
        onNavigateSection={onNavigateSection}
        onOpenAuth={onOpenAuth}
      />
      <section id="accueil" className="relative isolate flex min-h-[620px] items-center overflow-hidden bg-[#C43914] lg:min-h-[calc(100svh-5rem)]">
        <img
          src="/images/enfant.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[58%_center]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#C43914]/70 to-[#1E2430]/20" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-20 sm:px-10 lg:px-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/90">
              Les Enfants du Soleil · Madagascar
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Apprendre aujourd’hui, construire l’avenir ensemble.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              TeachMe rassemble les élèves autour du partage, de l’entraide et de ressources
              pédagogiques utiles, en classe comme à distance.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#A82E0E] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#FFF7F3]"
              >
                Rejoindre TeachMe
                <UsersRound className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('fonctionnement')}
                className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Découvrir la plateforme
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/90">
              <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4" />Ressources pédagogiques</span>
              <span className="inline-flex items-center gap-2"><UsersRound className="h-4 w-4" />Entraide entre élèves</span>
            </div>
          </div>
        </div>
      </section>

      <section id="fonctionnement" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Simple et collaboratif</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Comment fonctionne TeachMe ?</h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">Un espace pensé pour faciliter les échanges et rendre l’apprentissage plus collectif.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <StepCard number="01" icon={<UsersRound className="h-5 w-5" />} title="Rejoindre la communauté" text="Créez un compte avec un mot de passe sécurisé et rejoignez votre classe." />
            <StepCard number="02" icon={<BookOpen className="h-5 w-5" />} title="Explorer les ressources" text="Consultez les cours, fiches et exercices partagés par les membres de votre classe." />
            <StepCard number="03" icon={<Video className="h-5 w-5" />} title="Apprendre ensemble" text="Participez à des sessions d’entraide et partagez vos connaissances avec les autres élèves." />
          </div>
        </div>
      </section>

      <section id="classes" className="scroll-mt-8 bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Du primaire au lycée</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Les classes TeachMe</h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">Choisissez votre niveau lors de l’inscription pour rejoindre le bon espace d’apprentissage.</p>
          </div>
          {classesLoading ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Chargement des classes...</p>
          ) : classesError ? (
            <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-center text-sm text-[#991B1B]">
              <p>{classesError}</p>
              <button type="button" onClick={onRefreshClasses} className="mt-3 font-semibold underline">Réessayer</button>
            </div>
          ) : classes.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Aucune classe n’est disponible pour le moment.</p>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {classGroups.map(([level, levelClasses], index) => {
                const LevelIcon = level === 'Primaire'
                  ? BookOpen
                  : level === 'Collège'
                    ? Calculator
                    : GraduationCap;
                const isExpanded = expandedLevel === level;
                return (
                  <motion.article
                    key={level}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: index * 0.05 }}
                    className={`overflow-hidden rounded-3xl border bg-white shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-colors ${
                      isExpanded ? 'border-[#C43914]' : 'border-[#E7E3DD] hover:border-[#F3CFC4]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedLevel(isExpanded ? null : level)}
                      className="group flex w-full items-center gap-4 p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                    >
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDF2EE] text-[#C43914] transition-transform duration-300 group-hover:scale-105">
                        <LevelIcon className="h-7 w-7" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-semibold text-[#1E2430]">{level}</span>
                        <span className="mt-1 block text-sm text-[#525C6E]">
                          {levelClasses.length} classes · {levelClasses[0]?.nom} à {levelClasses[levelClasses.length - 1]?.nom}
                        </span>
                      </span>
                      <ChevronDown className={`h-5 w-5 shrink-0 text-[#A82E0E] transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key="class-list"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-[#E7E3DD] px-6 pb-6 pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#788296]">Choisir une classe</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {levelClasses.map((schoolClass) => {
                                const isSelected = selectedClassId === schoolClass.id;
                                const courseCount = publicCourses.filter((course) => course.classeId === schoolClass.id).length;
                                return (
                                  <button
                                    key={schoolClass.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => setSelectedClassId(isSelected ? null : schoolClass.id)}
                                    className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] ${
                                      isSelected
                                        ? 'border-[#C43914] bg-[#C43914] text-white shadow-md'
                                        : 'border-[#F3CFC4] bg-white text-[#A82E0E] hover:bg-[#FDF2EE]'
                                    }`}
                                  >
                                    {schoolClass.nom}
                                    <span className={`ml-1.5 text-xs ${isSelected ? 'text-white/80' : 'text-[#788296]'}`}>
                                      {courseCount ? `${courseCount} cours` : 'bientôt'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <a
                              href="#cours-publics"
                              onClick={() => {
                                if (!selectedClassId || !levelClasses.some((schoolClass) => schoolClass.id === selectedClassId)) {
                                  setSelectedClassId(levelClasses[0]?.id ?? null);
                                }
                              }}
                              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                            >
                              Explorer les cours
                              <ArrowRight className="h-4 w-4" />
                            </a>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section id="cours-publics" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Accès libre</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Cours accessibles à tous</h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">Les cours sélectionnés et publiés par l’équipe TeachMe sont consultables sans compte. Cliquez sur une carte pour ouvrir sa page de cours.</p>
            <button
              type="button"
              onClick={() => onNavigateSection('catalog')}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#F3CFC4] bg-white px-5 py-2.5 text-sm font-semibold text-[#A82E0E] transition hover:-translate-y-0.5 hover:bg-[#FDF2EE]"
            >
              Voir tous les cours
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {selectedClassId && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
              <span className="rounded-full bg-[#FDF2EE] px-4 py-2 font-semibold text-[#A82E0E]">
                Classe sélectionnée : {selectedClass?.nom ?? 'Classe'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedClassId(null)}
                className="font-semibold text-[#525C6E] underline underline-offset-4 hover:text-[#A82E0E]"
              >
                Afficher toutes les classes
              </button>
            </div>
          )}
          {publicCoursesLoading ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Chargement des cours...</p>
          ) : publicCoursesError ? (
            <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-center text-sm text-[#991B1B]">
              <p>{publicCoursesError}</p>
              <button type="button" onClick={onRefreshPublicCourses} className="mt-3 font-semibold underline">Réessayer</button>
            </div>
          ) : publicCourses.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Aucun cours public n’est publié pour le moment. Revenez bientôt.</p>
          ) : visiblePublicCourses.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">
              Aucun cours public n’est encore proposé en {selectedClass?.nom ?? 'cette classe'}.
            </p>
          ) : (
            <div className="mt-10 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visiblePublicCourses.map((course, index) => {
                const CourseIcon = course.illustration === 'fractions'
                  ? PieChart
                  : course.illustration === 'equations'
                    ? Calculator
                    : course.illustration === 'mouvement'
                      ? FlaskConical
                      : CircleHelp;
                return (
                  <motion.article
                    key={course.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: index * 0.05 }}
                    className="overflow-hidden rounded-3xl border border-[#E7E3DD] bg-white shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-shadow hover:shadow-[0_24px_55px_-34px_rgba(30,36,48,0.42)]"
                  >
                    <button
                      type="button"
                      aria-label={`Ouvrir le cours : ${course.titre}`}
                      onClick={() => onOpenCourse(course.id)}
                      className="group relative block aspect-video w-full overflow-hidden bg-[#FDF2EE] text-[#C43914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                    >
                      <CourseIcon className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
                      {course.videoId && (
                        <img
                          src={`https://i.ytimg.com/vi/${course.videoId}/hqdefault.jpg`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                          }}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/65 via-transparent to-[#1E2430]/10" />
                      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                        {course.classeNom} · {course.matiere}
                      </span>
                      {course.videoId && (
                        <span className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#C43914] text-white shadow-lg transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">{course.matiere} · {course.classeNom}</p>
                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E2430]">{course.titre}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">{course.description}</p>
                      {course.videoCredit && (
                        <p className="mt-3 text-xs text-[#788296]">Vidéo proposée par {course.videoCredit}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id)}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                      >
                        Voir le cours
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section id="evenements" className="scroll-mt-8 overflow-hidden bg-[#FAF9F7] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Rencontres & découvertes</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Le savoir se partage aussi en direct.</h2>
              <p className="mt-4 text-base leading-relaxed text-[#525C6E]">
                Salons étudiants, échanges avec des professionnels et ateliers bénévoles : des rencontres en ligne ou en présentiel
                pour aider chacun à imaginer la suite.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => onNavigateSection('evenements')} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E]">
                  Voir tous les événements
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => onNavigateSection('evenements')} className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#525C6E] transition hover:border-[#C43914] hover:text-[#A82E0E]">
                  Proposer une rencontre
                  <CalendarDays className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="relative min-h-[310px] overflow-hidden rounded-3xl bg-[#8F280F]">
              <img src="/images/online-collaboration.webp" alt="Des participants échangent lors d'une rencontre éducative" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#43130D]/90 via-[#6F1C0E]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">À découvrir sur TeachMe</p>
                <p className="mt-2 max-w-lg font-display text-2xl font-semibold leading-snug text-white sm:text-3xl">
                  Une rencontre peut révéler une vocation.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-white">
                  {['Salon étudiant', 'Découverte métier', 'Atelier bénévole'].map((format) => (
                    <span key={format} className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5 backdrop-blur-sm">{format}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-8 bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <OnlineLearningPhoto />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">À propos</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Une communauté qui fait grandir le savoir.</h2>
            <p className="mt-5 text-base leading-relaxed text-[#525C6E]">
              TeachMe est une plateforme d’entraide scolaire pour les élèves accompagnés par
              l’ONG Les Enfants du Soleil Madagascar et leur communauté éducative.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">
              Son objectif : faciliter l’accès aux ressources pédagogiques, encourager le partage
              entre élèves et créer des occasions d’apprendre ensemble, dans un cadre bienveillant.
            </p>
            <button type="button" onClick={() => onNavigateSection('fonctionnement')} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#C43914] hover:text-[#A82E0E]">
              Voir comment ça marche
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section id="agir" className="scroll-mt-8 bg-[#FAF9F7] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Agir avec TeachMe</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">
              Vos compétences peuvent ouvrir de nouvelles portes.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">
              Offrez du temps, des savoirs ou des opportunités professionnelles aux enfants et aux jeunes accompagnés par l’association.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {contributionActions.map(({ icon: Icon, title, text, action, href }) => (
              <article key={title} className="flex flex-col rounded-3xl border border-[#E7E3DD] bg-white p-6 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF2EE] text-[#C43914]">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#1E2430]">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#525C6E]">{text}</p>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                >
                  {action}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#1E2430] text-white">
          <img
            src="/images/contact-online.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#1E2430]/80 to-[#1E2430]/55" />
          <div className="relative grid gap-8 p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center lg:p-14">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">Contact</p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl">Une idée pour soutenir les enfants ?</h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                Pour proposer un cours, une certification, un partenariat ou du bénévolat, contactez directement l’équipe des Enfants du Soleil.
              </p>
              <a href="mailto:contact@eds-madagascar.org" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white">
                <Mail className="h-4 w-4" />
                contact@eds-madagascar.org
              </a>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a
                href="https://eds-madagascar.org/faire-un-don/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C43914] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E]"
              >
                Faire un don
                <Heart className="h-4 w-4" />
              </a>
              <a
                href="https://eds-madagascar.org/contact/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Contacter l’association
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function StepCard({ number, icon, title, text }: { number: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="rounded-3xl border border-[#E7E3DD] bg-white p-6 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)]">
      <div className="flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDF2EE] text-[#C43914]">{icon}</span>
        <span className="font-display text-sm font-bold tracking-[0.14em] text-[#F3CFC4]">{number}</span>
      </div>
      <h3 className="mt-5 font-display text-lg font-semibold text-[#1E2430]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">{text}</p>
    </article>
  );
}

function PolicyPage({ page, onNavigatePage }: { page: 'conditions' | 'regles'; onNavigatePage: (page: PublicPage) => void }) {
  const isConditions = page === 'conditions';
  return (
    <main className="min-h-[65vh] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <button type="button" onClick={() => onNavigatePage('home')} className="inline-flex items-center gap-2 text-sm font-semibold text-[#C43914] hover:text-[#A82E0E]">
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </button>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">
          TeachMe · Les Enfants du Soleil Madagascar
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#1E2430] sm:text-5xl">
          {isConditions ? 'Conditions d’utilisation' : 'Règles de la communauté'}
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#525C6E]">
          {isConditions
            ? 'Ces conditions expliquent le cadre d’utilisation de TeachMe et les engagements attendus de chaque membre.'
            : 'Ces règles favorisent un espace d’apprentissage respectueux, sûr et accueillant pour tous.'}
        </p>
        <div className="mt-9 space-y-6">
          {(isConditions ? conditionsSections : rulesSections).map((section) => (
            <section key={section.title} className="rounded-3xl border border-[#E7E3DD] bg-white p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-[#1E2430]">{section.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#525C6E]">{section.text}</p>
            </section>
          ))}
        </div>
        <p className="mt-8 rounded-2xl bg-[#FDF2EE] p-4 text-xs leading-relaxed text-[#A82E0E]">
          Ces informations constituent une base de présentation et doivent être validées par l’ONG avant toute publication comme document juridique officiel.
        </p>
      </div>
    </main>
  );
}

const conditionsSections = [
  {
    title: '1. Compte et accès',
    text: 'Chaque membre utilise un compte personnel avec un identifiant unique et une adresse email de contact. Les adresses personnelles ne peuvent être utilisées que pour un seul compte; les adresses de l’ONG suivent les règles prévues pour les comptes concernés. Les informations communiquées doivent être exactes. Les inscriptions publiques sont activées après la création d’un mot de passe. Les comptes bénéficiaires créés par l’équipe autorisée conservent leur procédure de vérification et de validation.',
  },
  {
    title: '2. Usage pédagogique',
    text: 'TeachMe sert à apprendre, partager des ressources et participer à des activités d’entraide scolaire. Chaque membre est responsable des actions réalisées avec son compte et doit préserver la confidentialité de ses moyens de connexion.',
  },
  {
    title: '3. Ressources et contenus',
    text: 'Ne publiez que des contenus que vous êtes autorisé à partager. Respectez le travail de leurs auteurs, les droits applicables et la vie privée des personnes représentées. Les contenus contraires à ces conditions peuvent être retirés.',
  },
  {
    title: '4. Données et confidentialité',
    text: 'Les informations de compte sont utilisées pour faire fonctionner les services éducatifs. Les documents scolaires déposés dans l’espace dédié sont chiffrés; leur accès est réservé aux rôles autorisés par la plateforme.',
  },
  {
    title: '5. Sécurité et disponibilité',
    text: 'L’équipe peut restreindre ou suspendre un compte en cas d’utilisation abusive, de risque pour un membre ou de non-respect des règles. La plateforme peut évoluer ou être temporairement indisponible pour maintenance.',
  },
];

const rulesSections = [
  {
    title: 'Respecter chaque membre',
    text: 'Échangez avec bienveillance. Les insultes, menaces, discriminations, intimidations et comportements de harcèlement n’ont pas leur place dans les cours, les sessions ou les espaces de discussion.',
  },
  {
    title: 'Partager de façon responsable',
    text: 'Publiez des ressources utiles à l’apprentissage et vérifiez que vous avez le droit de les partager. N’usurpez pas l’identité d’une autre personne et ne diffusez pas de contenus trompeurs ou dangereux.',
  },
  {
    title: 'Protéger les informations personnelles',
    text: 'Ne publiez pas les coordonnées, images, identifiants ou documents scolaires d’une autre personne sans son accord. Gardez vos informations de connexion privées.',
  },
  {
    title: 'Contribuer aux sessions d’entraide',
    text: 'Respectez les horaires, les consignes de l’animateur et le temps de parole de chacun. Le partage d’écran et les ressources de la session doivent rester liés à son objectif éducatif.',
  },
  {
    title: 'Signaler un problème',
    text: 'Si un contenu ou un comportement vous préoccupe, informez l’équipe éducative ou le responsable ONG de votre établissement afin qu’il puisse vous accompagner.',
  },
];

export function PublicPages(props: PublicPagesProps) {
  const { page, courseId, onNavigatePage, onNavigateSection, onOpenAuth } = props;
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      {page === 'course' ? (
        <CoursePlayerPage
          courseId={courseId}
          courses={props.publicCourses}
          loading={props.publicCoursesLoading}
          error={props.publicCoursesError}
          onOpenCourse={props.onOpenCourse}
          onBackToCourses={() => onNavigateSection('catalog')}
          onRetry={props.onRefreshPublicCourses}
          onLogin={() => onOpenAuth('login')}
        />
      ) : page === 'catalog' ? (
        <CourseCatalogPage
          courses={props.publicCourses}
          classes={props.classes}
          loading={props.publicCoursesLoading}
          error={props.publicCoursesError}
          onOpenCourse={props.onOpenCourse}
          onBackHome={() => onNavigatePage('home')}
          onLogin={() => onOpenAuth('login')}
          onRetry={props.onRefreshPublicCourses}
        />
      ) : page === 'events' ? (
        <>
          <SiteHeader {...props} />
          <EventsPage
            onNavigateHome={() => onNavigatePage('home')}
            onSubmitProposal={props.onSubmitEventProposal}
          />
        </>
      ) : page === 'home' ? (
        <HomePage {...props} />
      ) : (
        <>
          <SiteHeader {...props} />
          <PolicyPage page={page} onNavigatePage={onNavigatePage} />
        </>
      )}
      <SiteFooter
        onNavigatePage={onNavigatePage}
        onNavigateSection={onNavigateSection}
      />
    </div>
  );
}
