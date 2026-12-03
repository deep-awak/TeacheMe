import { ArrowDown, BookOpen, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomeHowItWorksCarousel } from '@/components/auth/HomeHowItWorksCarousel';
import { HomeClassesSection } from '@/components/auth/HomeClassesSection';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';
import { publicAsset } from '@/lib/publicAsset';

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
      <section id="accueil" className="relative isolate flex min-h-[620px] items-center overflow-hidden bg-[#C43914] lg:min-h-[calc(100svh-5rem)]">
        <img
          src={publicAsset('assets/images/enfant.jpg')}
          alt=""
          aria-hidden="true"
          width={1440}
          height={619}
          decoding="sync"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[58%_center]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#C43914]/70 to-[#1E2430]/20" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-20 sm:px-10 lg:px-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/90">
              Plateforme pédagogique TeachMe
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Apprendre aujourd’hui, construire l’avenir ensemble.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              TeachMe rassemble les élèves autour du partage, de l’entraide et de ressources
              pédagogiques utiles, en classe comme à distance.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => onOpenAuth('register')}
                className="rounded-full bg-white text-[#A82E0E] shadow-lg hover:-translate-y-0.5 hover:bg-[#FFF7F3]"
              >
                Rejoindre TeachMe
                <UsersRound className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onNavigateSection('fonctionnement')}
                className="rounded-full border-white/70 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                Découvrir la plateforme
                <ArrowDown className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/90">
              <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4" />Ressources pédagogiques</span>
              <span className="inline-flex items-center gap-2"><UsersRound className="h-4 w-4" />Entraide entre élèves</span>
            </div>
          </div>
        </div>
      </section>

      <HomeHowItWorksCarousel />

      <HomeClassesSection classes={classes} publicCourses={publicCourses} loading={classesLoading} error={classesError} onRetry={onRefreshClasses} selectedClassId={selectedClassId} onSelectClass={setSelectedClassId} />

      <HomeCoursesSection courses={publicCourses} loading={publicCoursesLoading} error={publicCoursesError} onRetry={onRefreshPublicCourses} selectedClassId={selectedClassId} selectedClassName={selectedClass?.nom} onSelectClass={setSelectedClassId} onOpenCourse={onOpenCourse} onNavigateSection={onNavigateSection} />

      <HomeImpactSections onNavigateSection={onNavigateSection} onNavigatePage={onNavigatePage} />
    </>
  );
}


