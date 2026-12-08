import {
  ArrowDown,
  ArrowRight,
  Calculator,
  FlaskConical,
  Globe,
  Trophy,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomeHowItWorksCarousel } from '@/components/auth/HomeHowItWorksCarousel';
import { HomeClassesSection } from '@/components/auth/HomeClassesSection';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';
import { publicAsset } from '@/lib/publicAsset';

const heroStudentsImg = publicAsset('assets/images/hero/hero-students.webp');
const heroSkyImg = publicAsset('assets/images/hero/hero-sky.webp');

const SKILL_DOMAINS = [
  {
    title: 'Mathématiques',
    subtitle: 'Calcul, fractions & géométrie',
    icon: Calculator,
    cardClass: 'bg-[#FDF2EE] border-[#F6D5CA] hover:border-[#C43914]/45',
    iconClass: 'bg-[#C43914] text-white',
    target: 'cours-publics',
  },
  {
    title: 'Sciences & Labo',
    subtitle: 'Physique, chimie & expériences',
    icon: FlaskConical,
    cardClass: 'bg-[#ECFDF5] border-[#CBEFE0] hover:border-[#059669]/45',
    iconClass: 'bg-[#059669] text-white',
    target: 'cours-publics',
  },
  {
    title: 'Langues & Lecture',
    subtitle: 'Français, anglais & expression',
    icon: Globe,
    cardClass: 'bg-[#EFF6FF] border-[#D2E3FC] hover:border-[#2563EB]/45',
    iconClass: 'bg-[#2563EB] text-white',
    target: 'cours-publics',
  },
  {
    title: 'Défis & Direct',
    subtitle: 'Ateliers, quiz & entraide live',
    icon: Trophy,
    cardClass: 'bg-[#FEF6E6] border-[#F6E2B3] hover:border-[#D97706]/45',
    iconClass: 'bg-[#D97706] text-white',
    target: 'evenements',
  },
];

export function HomePage({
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
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const selectedClass = classes.find((schoolClass) => schoolClass.id === selectedClassId);

  return (
    <>
      <SiteHeader
        onNavigatePage={onNavigatePage}
        onNavigateSection={onNavigateSection}
        onOpenAuth={onOpenAuth}
      />
      <section id="accueil" className="bg-[#FAF9F7]">
        {/* Centered luminous sky hero with clouds behind large transparent student group */}
        <div className="relative overflow-hidden border-b border-[#EAE3DA] bg-[#D6ECFE] px-5 pt-14 sm:px-8 sm:pt-20 lg:px-10 lg:pt-24">
          <img
            src={heroSkyImg}
            alt=""
            aria-hidden="true"
            width={1376}
            height={650}
            referrerPolicy="no-referrer"
            decoding="sync"
            fetchPriority="high"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent"
          />

          <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center text-center">
            <h1 className="max-w-3xl text-balance font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#1E2430] sm:text-5xl lg:text-[3.75rem]">
              Apprendre aujourd’hui,{' '}
              <span className="text-[#C43914]">construire l’avenir</span> ensemble.
            </h1>

            <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-[#2C3444] sm:text-lg">
              TeachMe rassemble les élèves autour de cours illustrés, de quiz motivants et de séances d’entraide en direct, du primaire au lycée.
            </p>

            <div className="relative z-20 mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="rounded-full shadow-sm hover:-translate-y-0.5"
              >
                Rejoindre TeachMe
                <UsersRound className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigateSection('fonctionnement')}
                className="rounded-full border-[#E3DBD0] bg-white/95 text-[#1E2430] hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
              >
                Découvrir la plateforme
                <ArrowDown className="h-4 w-4" />
              </Button>
            </div>

            <div className="relative z-10 -mt-1 w-full max-w-[1160px] sm:-mt-3 lg:-mt-6">
              <img
                src={heroStudentsImg}
                alt="Groupe d’élèves souriants et enthousiastes apprenant ensemble sur TeachMe"
                width={1376}
                height={578}
                referrerPolicy="no-referrer"
                decoding="sync"
                fetchPriority="high"
                className="mx-auto block w-full object-contain object-bottom select-none"
              />
            </div>
          </div>
        </div>

        {/* Generous bottom spacing before Explorer par domaine & following sections */}
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">
                Explorer par domaine
              </h2>
              <button
                type="button"
                onClick={() => onNavigateSection('catalog')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A82E0E] hover:underline"
              >
                Tout le catalogue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SKILL_DOMAINS.map(({ title, subtitle, icon: Icon, cardClass, iconClass, target }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => onNavigateSection(target)}
                  className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${cardClass}`}
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-200 group-hover:scale-105 ${iconClass}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-base font-bold text-foreground">{title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{subtitle}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <HomeHowItWorksCarousel />

      <HomeClassesSection
        classes={classes}
        publicCourses={publicCourses}
        loading={classesLoading}
        error={classesError}
        onRetry={onRefreshClasses}
        selectedClassId={selectedClassId}
        onSelectClass={setSelectedClassId}
      />

      <HomeCoursesSection
        courses={publicCourses}
        loading={publicCoursesLoading}
        error={publicCoursesError}
        onRetry={onRefreshPublicCourses}
        selectedClassId={selectedClassId}
        selectedClassName={selectedClass?.nom}
        onSelectClass={setSelectedClassId}
        onOpenCourse={onOpenCourse}
        onNavigateSection={onNavigateSection}
      />

      <HomeImpactSections onNavigateSection={onNavigateSection} onNavigatePage={onNavigatePage} />
    </>
  );
}
