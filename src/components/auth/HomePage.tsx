import {
  ArrowDown,
  ArrowRight,
  BookOpen,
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

const storysetHeroImg = publicAsset('assets/images/storyset/storyset_hero_learning_1796713492241.webp');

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
      <section
        id="accueil"
        className="bg-[#FAF9F7] px-5 pt-10 pb-20 sm:px-8 sm:pb-24 lg:px-10 lg:pt-14 lg:pb-28"
      >
        <div className="mx-auto max-w-7xl space-y-16 lg:space-y-20">
          {/* Open split hero: transparent illustration renders directly on the page background */}
          <div className="grid items-center gap-8 pb-4 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-6">
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">
                Plateforme pédagogique TeachMe
              </p>
              <h1 className="mt-4 text-balance font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
                Apprendre aujourd’hui,{' '}
                <span className="text-[#C43914]">construire l’avenir</span> ensemble.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                TeachMe rassemble les élèves autour de cours illustrés, de quiz motivants et de séances d’entraide en direct, du primaire au lycée.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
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
                  className="rounded-full border-[#E3DBD0] bg-white text-foreground hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
                >
                  Découvrir la plateforme
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#C43914]" />
                  Cours gratuits par classe
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <UsersRound className="h-4 w-4 text-[#C43914]" />
                  Entraide entre pairs
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <img
                src={storysetHeroImg}
                alt="Illustration d’élèves collaborant avec livres, ordinateur et outils d’apprentissage"
                width={1200}
                height={675}
                decoding="sync"
                fetchPriority="high"
                className="w-full max-w-2xl object-contain"
              />
            </div>
          </div>

          {/* Interactive Subject / Skill Strip */}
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
