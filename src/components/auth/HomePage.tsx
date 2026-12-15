import { PlayCircle, Sparkles, UsersRound } from 'lucide-react';
import { useState } from 'react';
import heroIllustrationHdImg from '@/assets/images/hero_illustration_hd_1797331171991.jpg';
import { Button } from '@/components/ui';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomeHowItWorksCarousel } from '@/components/auth/HomeHowItWorksCarousel';
import { HomeClassesSection } from '@/components/auth/HomeClassesSection';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';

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
  const [heroImgError, setHeroImgError] = useState(false);
  const selectedClass = classes.find((schoolClass) => schoolClass.id === selectedClassId);

  const heroHighlights = [
    {
      value: classes.length > 0 ? String(classes.length) : '6ème – Tle',
      label: classes.length > 0 ? 'Classes actives' : 'Collège & Lycée',
    },
    {
      value: publicCourses.length > 0 ? String(publicCourses.length) : 'Drive',
      label: publicCourses.length > 0 ? 'Cours publics' : 'Fiches & PDF classés',
    },
    {
      value: 'Quiz & XP',
      label: 'Défis par classe',
    },
    {
      value: 'Live Meet',
      label: 'Entraide avec mentors',
    },
  ];

  return (
    <>
      <SiteHeader
        onNavigatePage={onNavigatePage}
        onNavigateSection={onNavigateSection}
        onOpenAuth={onOpenAuth}
      />
      <section
        id="accueil"
        className="relative overflow-hidden bg-white"
      >
        {/* Subtle luminous sky-blue ambient wash matching the reference composition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(14,165,233,0.10),rgba(224,242,254,0.38)_36%,transparent_70%)]"
        />

        <SectionRoadPath
          desktopViewBox="0 0 1440 760"
          desktopPath="M 1180 620 C 1270 675, 1250 725, 1220 760"
          exitPercentDesktop={84.72}
          strokeColor="#0EA5E9"
          strokeOpacity={0.24}
        />

        <div className="relative z-10 flex flex-col justify-between lg:min-h-[calc(100svh-76px)]">
          {/* Split Hero Content */}
          <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 pt-10 pb-12 sm:px-8 sm:pt-14 sm:pb-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-10 lg:py-12">
            {/* Left Copy Column */}
            <div className="flex flex-col items-start text-left">
              <h1 className="text-balance font-display text-[2.5rem] leading-[1.18] font-extrabold tracking-tight text-[#0F172A] sm:text-5xl sm:leading-[1.18] lg:text-[3.75rem]">
                <span className="block text-[#0F172A]">Andao</span>
                <span className="mt-1 block text-[#0284C7]">hiboss ee!</span>
              </h1>

              <p className="mt-7 max-w-lg text-base leading-[1.85] text-[#475569] sm:text-[1.0625rem]">
                <strong className="font-semibold text-[#0F172A]">
                  Fa ny fianarana lova tsara indrindra
                </strong>
                , ny hany loharanom-pahalalana tsy mety ritra. Rejoins Hiboss de la 6ème à la Terminale : cours illustrés, quiz rapides, défis par classe et entraide en direct.
              </p>

              <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row sm:items-center">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => onOpenAuth('register')}
                  className="min-h-12 w-full rounded-xl bg-[#0284C7] px-7 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(14,165,233,0.48)] transition-transform hover:-translate-y-0.5 hover:bg-[#0369A1] sm:w-auto"
                >
                  Rejoindre Hiboss
                  <UsersRound className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigateSection('cours-publics')}
                  className="min-h-12 w-full rounded-xl border-[#CBD5E1] bg-white px-6 text-sm font-semibold text-[#0F172A] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] hover:text-[#0369A1] sm:w-auto"
                >
                  Explorer les cours
                  <PlayCircle className="h-4 w-4 text-[#0284C7]" />
                </Button>
              </div>
            </div>

            {/* Right Hero Editorial Vector Illustration */}
            <div className="relative flex items-center justify-center">
              {heroImgError ? (
                <div className="relative flex aspect-[4/3] w-full max-w-lg flex-col items-center justify-center gap-3 rounded-3xl border border-[#DCE8F5] bg-gradient-to-br from-[#E0F2FE] via-white to-[#FEF3C7] p-8 text-center">
                  <Sparkles className="h-12 w-12 text-[#0EA5E9]" />
                  <p className="font-display text-xl font-bold text-[#0F172A]">Andao hiboss ee!</p>
                  <p className="text-sm text-[#475569]">Cours, quiz et entraide scolaire de la 6ème à la Terminale</p>
                </div>
              ) : (
                <img
                  src={heroIllustrationHdImg}
                  alt="Illustration d’un élève enthousiaste entouré d’un ordinateur, de cahiers ouverts, de fiches de couleurs et de tracés créatifs"
                  width={1100}
                  height={894}
                  referrerPolicy="no-referrer"
                  decoding="sync"
                  fetchPriority="high"
                  onError={() => setHeroImgError(true)}
                  className="relative z-10 mx-auto block h-auto w-full max-w-[440px] object-contain mix-blend-multiply select-none sm:max-w-[540px] lg:max-h-[56svh] lg:w-auto lg:max-w-[600px]"
                />
              )}
            </div>
          </div>

          {/* Full-Width Tinted Bottom Highlight Bar */}
          <div className="border-y border-[#E0F2FE] bg-[#F0F8FF]">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-6 px-4 py-7 text-center sm:px-8 sm:py-8 md:grid-cols-4 md:gap-8 lg:px-10">
              {heroHighlights.map((item) => (
                <div key={item.label} className="flex flex-col items-center justify-center">
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#0284C7] tabular-nums sm:text-[1.85rem]">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#475569] sm:text-sm">
                    {item.label}
                  </p>
                </div>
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

      <HomeImpactSections
        onNavigateSection={onNavigateSection}
        onNavigatePage={onNavigatePage}
        onOpenAuth={onOpenAuth}
      />
    </>
  );
}
