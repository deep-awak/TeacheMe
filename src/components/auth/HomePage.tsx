import { ArrowDown, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomeHowItWorksCarousel } from '@/components/auth/HomeHowItWorksCarousel';
import { HomeClassesSection } from '@/components/auth/HomeClassesSection';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';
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
        {/* Centered luminous sky hero sized to exact remaining viewport (100svh - header) */}
        <div className="relative flex h-[calc(100svh-76px)] min-h-[540px] flex-col justify-end overflow-hidden border-b border-[#EAE3DA] bg-[#D6ECFE] px-5 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pt-12">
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

          {/* Continuous dotted road starting from top-left sky and leading down to the next section */}
          <SectionRoadPath
            desktopViewBox="0 0 1440 760"
            desktopPath="M -20 110 C 110 85, 225 145, 192 225 C 160 305, 55 278, 92 194 C 125 118, 285 205, 420 275 C 640 385, 1020 140, 1260 280 C 1365 342, 1260 560, 1220 760"
            mobileViewBox="0 0 400 560"
            mobilePath="M -10 55 C 55 45, 85 110, 48 145 C 12 178, -5 105, 42 115 C 95 128, 220 220, 320 295 C 375 338, 345 455, 330 560"
            exitPercentDesktop={84.72}
            strokeColor="#1D4ED8"
            strokeOpacity={0.34}
          />

          <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-end text-center">
            <div className="flex shrink-0 flex-col items-center pt-4 sm:pt-8 lg:pt-12">
              <h1 className="max-w-3xl text-balance font-display text-3xl font-bold leading-[1.06] tracking-tight text-[#1E2430] sm:text-5xl lg:text-[3.5rem]">
                L’école, notre{' '}
                <span className="text-[#C43914]">plus bel héritage</span>.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#2C3444] sm:text-base lg:text-lg">
                Sur Hiboss — du malagasy « boss », allons à l’école — accédez à la source de savoir incontestable : cours illustrés, quiz motivants et entraide en direct, du CP à la Terminale.
              </p>

              <div className="relative z-20 mt-5 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => onOpenAuth('register')}
                  className="shadow-sm hover:-translate-y-0.5"
                >
                  Rejoindre Hiboss
                  <UsersRound className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigateSection('fonctionnement')}
                  className="border-[#E3DBD0] bg-white/95 text-[#1E2430] hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
                >
                  Découvrir la plateforme
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="relative z-10 -mt-1 flex min-h-0 w-full max-w-[1120px] flex-1 items-end justify-center sm:-mt-2 lg:-mt-4">
              <img
                src={heroStudentsImg}
                alt="Groupe d’élèves souriants et enthousiastes apprenant ensemble sur Hiboss"
                width={1376}
                height={578}
                referrerPolicy="no-referrer"
                decoding="sync"
                fetchPriority="high"
                className="mx-auto block h-full max-h-[38svh] w-auto max-w-full object-contain object-bottom select-none sm:max-h-[43svh] lg:max-h-[47svh]"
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
