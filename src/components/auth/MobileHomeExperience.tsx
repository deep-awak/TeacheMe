import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Compass,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Home,
  LogIn,
  Menu,
  MessageSquarePlus,
  Minus,
  Newspaper,
  Plus,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react';
import mobileLoginStudentImg from '@/assets/images/mobile_login_student_hero_1797401872188.jpg';
import mobileStudyLaptopImg from '@/assets/images/mobile_study_laptop_real_1797401869902.jpg';
import mobileCoursesLibraryImg from '@/assets/images/mobile_courses_library_real_1797401872355.jpg';
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import mobileMissionCelebrateImg from '@/assets/images/mobile_mission_celebrate_real_1797401873321.jpg';
import mobileMentorSupportImg from '@/assets/images/mobile_mentor_support_real_1797401872329.jpg';
import avatarHiboss1Img from '@/assets/images/avatar_hiboss_1_1797335686851.jpg';
import avatarHiboss2Img from '@/assets/images/avatar_hiboss_2_1797335687295.jpg';
import avatarHiboss3Img from '@/assets/images/avatar_hiboss_3_1797335688578.jpg';
import avatarHiboss4Img from '@/assets/images/avatar_hiboss_4_1797335687326.jpg';
import avatarHiboss5Img from '@/assets/images/avatar_hiboss_5_1797335687974.jpg';
import avatarHiboss6Img from '@/assets/images/avatar_hiboss_6_1797335689580.jpg';
import {
  BrandMark,
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui';
import { cn } from 'cn';
import type { Course, SchoolClass } from '@/shared';
import type { AuthMode, PublicPage } from '@/types/navigation';

type MobileScreenId = 'login' | 'cours' | 'fonctionnement' | 'evenements' | 'mission' | 'contact';

const SCREEN_ORDER: Array<{
  id: MobileScreenId;
  title: string;
  shortLabel: string;
  thumb: string;
  avatar: string;
}> = [
  {
    id: 'login',
    title: 'Connexion',
    shortLabel: 'Connexion',
    thumb: mobileLoginStudentImg,
    avatar: avatarHiboss1Img,
  },
  {
    id: 'cours',
    title: 'Cours publics',
    shortLabel: 'Cours',
    thumb: mobileCoursesLibraryImg,
    avatar: avatarHiboss2Img,
  },
  {
    id: 'fonctionnement',
    title: 'Comment ça marche',
    shortLabel: 'Étapes',
    thumb: mobileStudyLaptopImg,
    avatar: avatarHiboss3Img,
  },
  {
    id: 'evenements',
    title: 'Événements',
    shortLabel: 'Ateliers',
    thumb: mobileEventsWorkshopImg,
    avatar: avatarHiboss4Img,
  },
  {
    id: 'mission',
    title: 'Mission & Agir',
    shortLabel: 'Mission',
    thumb: mobileMissionCelebrateImg,
    avatar: avatarHiboss5Img,
  },
  {
    id: 'contact',
    title: 'FAQ & Rejoindre',
    shortLabel: 'Aide',
    thumb: mobileMentorSupportImg,
    avatar: avatarHiboss6Img,
  },
];

const HOW_STEPS = [
  {
    num: '01',
    title: 'Choisis ta classe',
    text: 'Accède en 1 clic aux cours de ta classe de la 6ème à la Terminale.',
    photo: mobileStudyLaptopImg,
    alt: 'Deux lycéens travaillant ensemble sur ordinateur portable et cahiers',
  },
  {
    num: '02',
    title: 'Révise avec les cours',
    text: 'Lis des fiches claires, regarde les leçons et garde tes notes sur Drive.',
    photo: mobileCoursesLibraryImg,
    alt: 'Bureau lumineux d’étudiant avec livres, tablette et casque audio',
  },
  {
    num: '03',
    title: 'Entraide en direct',
    text: 'Pose tes questions aux mentors et prépare tes examens en équipe.',
    photo: mobileMentorSupportImg,
    alt: 'Mentore souriante expliquant un exercice à une élève',
  },
  {
    num: '04',
    title: 'Progresse chaque jour',
    text: 'Relève des quiz rapides et suis tes progrès avec tes camarades.',
    photo: mobileMissionCelebrateImg,
    alt: 'Amis lycéens souriants marchant ensemble sur le campus avec leurs cahiers',
  },
];

const AGIR_CARDS = [
  {
    icon: BookOpen,
    title: 'Offrir un cours',
    tone: 'bg-[#F0F9FF] text-[#0284C7]',
    href: 'mailto:contact@hiboss.mg?subject=Proposer%20un%20cours%20sur%20Hiboss',
  },
  {
    icon: GraduationCap,
    title: 'Devenir mentor',
    tone: 'bg-[#FEF9E7] text-[#D97706]',
    href: 'mailto:contact@hiboss.mg?subject=Devenir%20mentor%20sur%20Hiboss',
  },
  {
    icon: Award,
    title: 'Soutenir les défis',
    tone: 'bg-[#EFFCF8] text-[#0D9488]',
    href: 'mailto:contact@hiboss.mg?subject=Collaboration%20Hiboss',
  },
  {
    icon: HeartHandshake,
    title: 'Accompagner',
    tone: 'bg-[#F4F8FC] text-[#0F172A]',
    href: 'mailto:contact@hiboss.mg?subject=Accompagnement%20scolaire%20Hiboss',
  },
];

const MOBILE_FAQ = [
  {
    q: 'Est-ce gratuit pour les élèves ?',
    a: 'Oui, tous les cours publics, classes et ateliers communautaires sont 100 % gratuits.',
  },
  {
    q: 'Que veut dire « Andao hiboss ee! » ?',
    a: 'En malagasy, « boss » signifie réviser ou étudier : c’est notre cri pour étudier ensemble avec fierté.',
  },
  {
    q: 'Comment fonctionne Google Drive ?',
    a: 'Ton compte Google te permet de ranger tes fiches et PDF dans ton espace personnel sans rien perdre.',
  },
];

function PhotoWithFallback({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={cn('flex items-center justify-center bg-gradient-to-br from-[#E0F2FE] to-[#F0F9FF]', className)}>
        <Sparkles className="h-8 w-8 text-[#0284C7]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function MobileHomeExperience({
  classes,
  courses,
  selectedClassId,
  onSelectClass,
  onOpenCourse,
  onNavigatePage,
  onNavigateSection,
  onOpenAuth,
}: {
  classes: SchoolClass[];
  courses: Course[];
  selectedClassId: string | null;
  onSelectClass: (id: string | null) => void;
  onOpenCourse: (courseId: string) => void;
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
  onOpenAuth: (mode: AuthMode) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [faqIndex, setFaqIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const activeScreen = SCREEN_ORDER[activeIndex] ?? SCREEN_ORDER[0];
  const filteredCourses = selectedClassId
    ? courses.filter((course) => course.classeId === selectedClassId)
    : courses;
  const visibleCourses = filteredCourses.slice(0, 3);
  const visibleClasses = classes.slice(0, 5);
  const currentStep = HOW_STEPS[stepIndex] ?? HOW_STEPS[0];

  const goPrev = () => setActiveIndex((prev) => Math.max(0, prev - 1));
  const goNext = () => setActiveIndex((prev) => Math.min(SCREEN_ORDER.length - 1, prev + 1));

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 56) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  /* ── SCREEN 0: LOGIN / ONBOARDING FIRST (Inspired by Left Phone) ─────────────────── */
  if (activeScreen.id === 'login') {
    return (
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex min-h-[100dvh] flex-col justify-between bg-white lg:hidden"
      >
        {/* Top segmented onboarding progress bar + Skip */}
        <div className="relative z-20 flex items-center gap-3 px-4 pt-3.5 pb-2">
          <div className="flex flex-1 items-center gap-1.5" role="tablist" aria-label="Écrans d’accueil">
            {SCREEN_ORDER.map((screen, idx) => (
              <button
                key={screen.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Aller à ${screen.title}`}
                onClick={() => setActiveIndex(idx)}
                className="flex min-h-11 flex-1 items-center"
              >
                <span
                  className={cn(
                    'block h-1 w-full rounded-full transition-colors duration-200',
                    idx <= activeIndex ? 'bg-[#0F172A]' : 'bg-[#CBD5E1]/80',
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setActiveIndex(1)}
            className="min-h-11 shrink-0 rounded-full px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            Passer
          </button>
        </div>

        {/* Hero realistic studio photo + floating real peer avatars + soft white fade */}
        <div className="relative flex-1 overflow-hidden bg-[#ECEEF1]">
          <PhotoWithFallback
            src={mobileLoginStudentImg}
            alt="Étudiante souriante consultant Hiboss sur son smartphone"
            className="h-full min-h-[42dvh] w-full object-cover object-top"
          />

          {/* Subtle floating peer avatars matching the reference */}
          <div aria-hidden="true" className="pointer-events-none absolute top-1/4 right-4 flex flex-col items-end gap-3.5">
            <img
              src={avatarHiboss2Img}
              alt=""
              width={96}
              height={96}
              referrerPolicy="no-referrer"
              className="mr-4 h-11 w-11 rounded-full object-cover ring-2 ring-white shadow-md"
            />
            <img
              src={avatarHiboss5Img}
              alt=""
              width={96}
              height={96}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-md"
            />
            <img
              src={avatarHiboss3Img}
              alt=""
              width={96}
              height={96}
              referrerPolicy="no-referrer"
              className="mr-2 h-11 w-11 rounded-full object-cover ring-2 ring-white shadow-md"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/90 to-transparent"
          />
        </div>

        {/* Bottom crisp white login action panel */}
        <div className="relative z-10 bg-white px-6 pt-1 pb-7 text-center">
          <h1 className="mx-auto max-w-xs font-display text-[1.9rem] font-extrabold leading-[1.15] tracking-tight text-[#0F172A]">
            Andao hiboss ee!
          </h1>
          <p className="mx-auto mt-2.5 max-w-xs text-sm leading-relaxed text-[#64748B]">
            Connecte-toi pour accéder à tes cours gratuits, quiz et entraide de la 6ème à la Terminale.
          </p>

          <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2.5">
            <Button
              type="button"
              size="lg"
              onClick={() => onOpenAuth('login')}
              className="h-13 w-full rounded-full bg-[#0F172A] text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.4)] hover:bg-[#0284C7]"
            >
              <LogIn className="h-4 w-4" />
              <span>Se connecter</span>
            </Button>

            <div className="mt-1 flex items-center justify-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-10 px-2 text-[#0284C7] hover:text-[#0369A1]"
              >
                Créer un compte
              </button>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-10 items-center gap-1 px-2 text-[#475569] hover:text-[#0F172A]"
              >
                <span>Explorer l’app</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── SCREENS 1..5: ONE-BY-ONE APP SECTIONS (Inspired by Right Phone) ─────────────── */
  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#BAE6FD]/70 via-[#E0F2FE]/35 to-[#F8FAFC] lg:hidden"
    >
      {/* Compact App Top Bar (<= 52px) */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 px-4 pt-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu Hiboss"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-xs"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="truncate font-display text-base font-bold text-[#0F172A]">
            {activeScreen.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigatePage('catalog')}
            aria-label="Rechercher un cours"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-xs"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            aria-label="Se connecter"
            className="flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-[#0F172A] shadow-xs"
          >
            <UserRound className="h-3.5 w-3.5 text-[#0284C7]" />
            <span>Connexion</span>
          </button>
        </div>
      </header>

      {/* Horizontal Story / Section Thumbnails Strip */}
      <div className="shrink-0 px-4 pt-1.5 pb-2.5">
        <div className="flex items-start gap-2.5 overflow-x-auto pb-1">
          {SCREEN_ORDER.map((screen, idx) => {
            const isActive = idx === activeIndex;
            if (screen.id === 'login') {
              return (
                <button
                  key={screen.id}
                  type="button"
                  onClick={() => setActiveIndex(0)}
                  className="flex w-16 shrink-0 flex-col items-center gap-1 text-center"
                >
                  <div className="relative h-14 w-14 rounded-full p-0.5 ring-2 ring-white shadow-xs">
                    <img
                      src={screen.avatar}
                      alt=""
                      width={96}
                      height={96}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-full object-cover"
                    />
                    <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0EA5E9] text-white ring-2 ring-white">
                      <Plus className="h-3 w-3" />
                    </span>
                  </div>
                  <span className="truncate text-[10px] font-semibold text-[#334155]">
                    {screen.shortLabel}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={screen.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="relative flex w-16 shrink-0 flex-col items-center gap-1 text-center"
              >
                <div
                  className={cn(
                    'relative h-16 w-14 overflow-hidden rounded-2xl transition-transform duration-200',
                    isActive
                      ? 'scale-[1.03] ring-2 ring-[#0284C7] ring-offset-2 ring-offset-[#E0F2FE]'
                      : 'opacity-85 hover:opacity-100',
                  )}
                >
                  <img
                    src={screen.thumb}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <img
                    src={screen.avatar}
                    alt=""
                    width={48}
                    height={48}
                    referrerPolicy="no-referrer"
                    className="absolute top-1.5 left-1.5 h-5 w-5 rounded-full object-cover ring-1.5 ring-white"
                  />
                </div>
                <span
                  className={cn(
                    'truncate text-[10px] font-semibold',
                    isActive ? 'text-[#0284C7]' : 'text-[#475569]',
                  )}
                >
                  {screen.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Single-Section Viewport Stage */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-24">
        {/* SCREEN 1: COURS PUBLICS & CLASSES */}
        {activeScreen.id === 'cours' && (
          <article className="rounded-[1.75rem] bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={avatarHiboss2Img}
                  alt=""
                  width={64}
                  height={64}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">Cours publics Hiboss</p>
                  <p className="text-[11px] text-[#64748B]">6ème à Terminale · Accès gratuit</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigatePage('catalog')}
                className="rounded-full bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
              >
                Tout voir
              </button>
            </div>

            <div className="mt-3.5 overflow-hidden rounded-2xl">
              <PhotoWithFallback
                src={mobileCoursesLibraryImg}
                alt="Bureau d’étude lumineux avec livres et tablette"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            {visibleClasses.length > 0 && (
              <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => onSelectClass(null)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                    selectedClassId === null
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-[#F1F5F9] text-[#475569]',
                  )}
                >
                  Toutes
                </button>
                {visibleClasses.map((schoolClass) => (
                  <button
                    key={schoolClass.id}
                    type="button"
                    onClick={() => onSelectClass(schoolClass.id)}
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                      selectedClassId === schoolClass.id
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-[#F1F5F9] text-[#475569]',
                    )}
                  >
                    {schoolClass.nom}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 space-y-2">
              {visibleCourses.length > 0 ? (
                visibleCourses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-colors hover:bg-[#F0F9FF]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {course.titre}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {course.matiere} · {course.classeNom ?? 'Public'}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#0284C7]" />
                  </button>
                ))
              ) : (
                <p className="rounded-2xl bg-[#F8FAFC] p-3 text-center text-xs text-[#64748B]">
                  Ouvre le catalogue pour parcourir toutes les matières disponibles.
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3.5 text-xs font-semibold text-[#475569]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0284C7] px-4 text-xs font-semibold text-white"
              >
                <span>Comment ça marche</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        )}

        {/* SCREEN 2: COMMENT FONCTIONNE HIBOSS */}
        {activeScreen.id === 'fonctionnement' && (
          <article className="rounded-[1.75rem] bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">Comment fonctionne Hiboss ?</p>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Prêt en 4 étapes simples
                </h2>
              </div>
              <span className="font-display text-lg font-extrabold text-[#0284C7] tabular-nums">
                {currentStep.num}
              </span>
            </div>

            <div className="mt-3.5 overflow-hidden rounded-2xl">
              <PhotoWithFallback
                src={currentStep.photo}
                alt={currentStep.alt}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="mt-3.5 grid grid-cols-4 gap-1.5">
              {HOW_STEPS.map((step, idx) => (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  className={cn(
                    'h-10 rounded-xl text-xs font-bold tabular-nums transition-colors',
                    idx === stepIndex
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-[#F1F5F9] text-[#475569]',
                  )}
                >
                  {step.num}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                {currentStep.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                {currentStep.text}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3.5 text-xs font-semibold text-[#475569]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Cours</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0284C7] px-4 text-xs font-semibold text-white"
              >
                <span>Événements</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        )}

        {/* SCREEN 3: ÉVÉNEMENTS (Fanned 3-Photo Collage like Right Phone!) */}
        {activeScreen.id === 'evenements' && (
          <article className="rounded-[1.75rem] bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={avatarHiboss4Img}
                  alt=""
                  width={64}
                  height={64}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">Ateliers &amp; Rencontres</p>
                  <p className="text-[11px] text-[#64748B]">Orientation · BEPC &amp; Bac</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigatePage('events')}
                className="rounded-full bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
              >
                Agenda
              </button>
            </div>

            {/* Layered overlapping fanned real photo collage */}
            <div className="relative mx-auto my-5 flex h-48 max-w-[300px] items-center justify-center">
              <div className="absolute left-1 h-40 w-36 -rotate-6 overflow-hidden rounded-2xl shadow-md ring-2 ring-white">
                <img
                  src={mobileStudyLaptopImg}
                  alt="Révisions en binôme sur ordinateur"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute right-1 h-40 w-36 rotate-6 overflow-hidden rounded-2xl shadow-md ring-2 ring-white">
                <img
                  src={mobileMissionCelebrateImg}
                  alt="Amis étudiants sur le campus"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative z-10 h-44 w-40 overflow-hidden rounded-2xl shadow-xl ring-2 ring-white">
                <img
                  src={mobileEventsWorkshopImg}
                  alt="Atelier interactif entre élèves et mentors"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Le savoir se vit en équipe
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Salons d’orientation, préparations d’examens et défis inter-classes en direct.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigatePage('events')}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-xs font-semibold text-white"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Voir les événements</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-10 items-center justify-center gap-1 rounded-full bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0F172A]"
              >
                <span>Suivant</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        )}

        {/* SCREEN 4: MISSION & AGIR AVEC HIBOSS */}
        {activeScreen.id === 'mission' && (
          <article className="rounded-[1.75rem] bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)]">
            <div className="overflow-hidden rounded-2xl">
              <PhotoWithFallback
                src={mobileMissionCelebrateImg}
                alt="Lycéens et étudiants avançant ensemble sur le campus"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="mt-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D97706]">
                Notre mission
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                Fa ny fianarana lova tsara indrindra
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Partage tes cours, anime un atelier ou soutiens des collégiens et lycéens.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {AGIR_CARDS.map(({ icon: Icon, title, tone, href }) => (
                <a
                  key={title}
                  href={href}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 rounded-2xl p-3.5 text-center transition-transform active:scale-[0.98]',
                    tone,
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-bold text-[#0F172A]">{title}</span>
                </a>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3.5 text-xs font-semibold text-[#475569]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Ateliers</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0284C7] px-4 text-xs font-semibold text-white"
              >
                <span>FAQ &amp; Rejoindre</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        )}

        {/* SCREEN 5: FAQ & REJOINDRE HIBOSS */}
        {activeScreen.id === 'contact' && (
          <div className="space-y-3.5">
            <article className="rounded-[1.75rem] bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Questions fréquentes
                </h2>
                <a
                  href="mailto:contact@hiboss.mg?subject=Question%20Hiboss"
                  className="inline-flex items-center gap-1 rounded-full bg-[#F0F9FF] px-3 py-1.5 text-xs font-semibold text-[#0284C7]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Écrire</span>
                </a>
              </div>

              <div className="mt-2 divide-y divide-[#E2E8F0]">
                {MOBILE_FAQ.map((item, idx) => {
                  const open = faqIndex === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setFaqIndex(open ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold text-[#0F172A]"
                      >
                        <span>{item.q}</span>
                        {open ? (
                          <Minus className="h-4 w-4 shrink-0 text-[#0284C7]" />
                        ) : (
                          <Plus className="h-4 w-4 shrink-0 text-[#64748B]" />
                        )}
                      </button>
                      {open && (
                        <p className="pb-3 text-xs leading-relaxed text-[#475569]">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="rounded-[1.75rem] bg-[#F0F7FF] p-5 text-center">
              <div className="mb-3 flex items-center justify-center -space-x-2" aria-hidden="true">
                {[avatarHiboss1Img, avatarHiboss2Img, avatarHiboss4Img, avatarHiboss6Img].map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    width={96}
                    height={96}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-white"
                  />
                ))}
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Prêt à commencer ?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Rejoins gratuitement la communauté Hiboss dès maintenant.
              </p>
              <Button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="mt-4 h-11 w-full rounded-full bg-[#0F172A] text-xs font-semibold text-white hover:bg-[#0284C7]"
              >
                Rejoindre Hiboss
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </article>
          </div>
        )}
      </main>

      {/* Floating Mobile App Pill Navigation Dock */}
      <nav
        aria-label="Navigation mobile"
        className="pointer-events-auto fixed inset-x-4 bottom-3 z-30 mx-auto flex h-14 max-w-md items-center justify-between rounded-full bg-white/95 px-2 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setActiveIndex(1)}
          className={cn(
            'inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors',
            activeScreen.id === 'cours'
              ? 'bg-[#0F172A] text-white'
              : 'text-[#475569] hover:text-[#0F172A]',
          )}
        >
          <Home className="h-4 w-4" />
          <span>Cours</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveIndex(2)}
          aria-label="Comment ça marche"
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
            activeScreen.id === 'fonctionnement'
              ? 'bg-[#0F172A] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]',
          )}
        >
          <Compass className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onOpenAuth('register')}
          aria-label="Créer un compte Hiboss"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-md transition-transform active:scale-95"
        >
          <Plus className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setActiveIndex(3)}
          aria-label="Événements"
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
            activeScreen.id === 'evenements'
              ? 'bg-[#0F172A] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]',
          )}
        >
          <CalendarDays className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveIndex(activeScreen.id === 'contact' ? 4 : 5)}
          aria-label="Mission et Aide"
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
            activeScreen.id === 'mission' || activeScreen.id === 'contact'
              ? 'bg-[#0F172A] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]',
          )}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </nav>

      {/* Mobile Drawer Menu Sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[min(20rem,88vw)] p-0">
          <SheetHeader className="border-b border-[#E2E8F0] px-5 py-4">
            <SheetTitle>
              <BrandMark />
            </SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-1 p-4">
            {SCREEN_ORDER.map((screen, idx) => (
              <button
                key={screen.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setMenuOpen(false);
                }}
                className={cn(
                  'flex min-h-11 items-center justify-between rounded-xl px-3 text-left text-sm font-semibold',
                  idx === activeIndex
                    ? 'bg-[#E0F2FE] text-[#0284C7]'
                    : 'text-[#0F172A] hover:bg-[#F8FAFC]',
                )}
              >
                <span>{screen.title}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ))}

            <Separator className="my-3" />

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigatePage('catalog');
              }}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              <BookOpen className="h-4 w-4 text-[#0284C7]" />
              <span>Catalogue des cours</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigateSection('evenements');
              }}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              <CalendarDays className="h-4 w-4 text-[#0284C7]" />
              <span>Tous les événements</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigatePage('actualites');
              }}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              <Newspaper className="h-4 w-4 text-[#0284C7]" />
              <span>Actualités Hiboss</span>
            </button>

            <div className="mt-4 grid gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="min-h-11 rounded-xl font-semibold"
              >
                Se connecter
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('register');
                }}
                className="min-h-11 rounded-xl bg-[#0284C7] font-semibold text-white"
              >
                Créer un compte
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
