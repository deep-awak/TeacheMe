import { ArrowDown, UsersRound } from 'lucide-react';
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

          {/* Sweeping sky dotted line with left loop and ascending right arc */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 760"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          >
            <path
              d="M -20 90 C 115 70, 225 140, 192 225 C 160 308, 52 282, 88 194 C 122 110, 290 225, 455 340 C 685 500, 965 465, 1185 315 C 1300 236, 1370 112, 1465 82"
              fill="none"
              stroke="#1D4ED8"
              strokeOpacity="0.32"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="1.5 9"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 400 560"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full lg:hidden"
          >
            <path
              d="M -10 55 C 55 45, 85 110, 48 145 C 12 178, -5 105, 42 115 C 95 128, 175 265, 305 245 C 360 236, 392 175, 412 135"
              fill="none"
              stroke="#1D4ED8"
              strokeOpacity="0.28"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="1.5 8"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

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
