import { PlayCircle, Sparkles, UsersRound } from 'lucide-react';
import { useState } from 'react';
import heroStudentBeanbagImg from '@/assets/images/hero_student_beanbag_real_1797577566227.jpg';
import { Button } from '@/components/ui';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { MobileHomeCarousel } from '@/components/auth/MobileHomeCarousel';
import { HomeHowItWorksCarousel } from '@/components/auth/HomeHowItWorksCarousel';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';

export function HomePage({
  onNavigatePage,
  onNavigateSection,
  onOpenCourse,
  onOpenAuth,
  classes,
  publicCourses,
  publicCoursesLoading,
  publicCoursesError,
  onRefreshPublicCourses,
}: Omit<PublicPagesProps, 'page' | 'onSubmitEventProposal'>) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const selectedClass = classes.find((schoolClass) => schoolClass.id === selectedClassId);

  const introSteps = [
    {
      title: 'Choisis ta classe',
      text: classes.length > 0
        ? `Sélectionne ton niveau parmi ${classes.length} classes actives de la 6ème à la Terminale pour accéder à tes cours.`
        : 'Sélectionne ton niveau scolaire de la 6ème à la Terminale pour accéder aux ressources adaptées.',
    },
    {
      title: 'Révise & organise',
      text: publicCourses.length > 0
        ? `Explore ${publicCourses.length} cours publics gratuits, quiz rapides et range tes propres fiches dans Drive.`
        : 'Consulte les cours publics clairs, exercices corrigés et garde tes documents classés dans Google Drive.',
    },
    {
      title: 'Échange avec un mentor',
      text: 'Participe aux ateliers en direct, pose tes questions et progresse chaque semaine avec la communauté Hiboss.',
    },
  ];

  return (
    <>
      <MobileHomeCarousel
        onNavigatePage={onNavigatePage}
        onOpenAuth={onOpenAuth}
      />

      <div className="hidden overflow-x-clip lg:block">
        <SiteHeader
          onNavigatePage={onNavigatePage}
          onNavigateSection={onNavigateSection}
          onOpenAuth={onOpenAuth}
        />
        <section
          id="accueil"
          className="relative overflow-hidden bg-white"
        >
        {/* Subtle luminous sky-blue ambient wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(14,165,233,0.10),rgba(224,242,254,0.34)_36%,transparent_70%)]"
        />

        <div className="relative z-10 flex flex-col justify-between lg:min-h-[calc(100svh-76px)]">
          {/* Split Hero Content */}
          <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-[clamp(1rem,4vw,3.5rem)] pt-10 pb-10 lg:grid-cols-[0.98fr_1.02fr] lg:gap-12 lg:py-10">
            {/* Left Copy Column */}
            <div className="flex flex-col items-start text-left">
              <h1 className="text-balance font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.15] font-bold tracking-tight text-[#0F172A]">
                <span className="block text-[#0F172A]">Andao</span>
                <span className="mt-1 block text-[#0284C7]">hiboss ee!</span>
              </h1>

              <p className="mt-6 max-w-lg text-[clamp(0.95rem,1.2vw,1.0625rem)] leading-[1.8] text-[#475569]">
                <strong className="font-semibold text-[#0F172A]">
                  Fa ny fianarana lova tsara indrindra
                </strong>
                , ny hany loharanom-pahalalana tsy mety ritra. Rejoins Hiboss de la 6ème à la Terminale : cours gratuits, quiz rapides et entraide en direct.
              </p>

              <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row sm:items-center">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => onOpenAuth('register')}
                  className="min-h-12 rounded-full bg-[#0284C7] px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(14,165,233,0.48)] transition-transform hover:-translate-y-0.5 hover:bg-[#0369A1] sm:min-w-[190px]"
                >
                  Rejoindre Hiboss
                  <UsersRound className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigateSection('cours-publics')}
                  className="min-h-12 rounded-full border-[#CBD5E1] bg-white px-7 py-3 text-sm font-semibold text-[#0F172A] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] hover:text-[#0369A1] sm:min-w-[180px]"
                >
                  Explorer les cours
                  <PlayCircle className="h-4 w-4 text-[#0284C7]" />
                </Button>
              </div>
            </div>

            {/* Right Hero Real Student Photography with Concentric Sky-Blue Rings */}
            <div className="relative flex items-center justify-center py-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E0F2FE]/70"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[350px] w-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#BAE6FD]/65"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 top-1/2 h-[260px] w-[260px] -translate-y-1/2 rounded-full bg-[#7DD3FC]/35"
              />
              {heroImgError ? (
                <div className="relative z-10 flex aspect-[4/3] w-full max-w-[540px] flex-col items-center justify-center gap-3 rounded-[2.25rem] bg-[#F0F8FF] p-8 text-center">
                  <Sparkles className="h-12 w-12 text-[#0EA5E9]" />
                  <p className="font-display text-xl font-bold text-[#0F172A]">Andao hiboss ee!</p>
                  <p className="text-sm text-[#475569]">Cours, quiz et entraide scolaire de la 6ème à la Terminale</p>
                </div>
              ) : (
                <div className="relative z-10 aspect-[4/3] w-full max-w-[540px] overflow-hidden rounded-[2.25rem] bg-[#E0F2FE] shadow-[0_26px_65px_-28px_rgba(2,132,199,0.34)]">
                  <img
                    src={heroStudentBeanbagImg}
                    alt="Étudiante souriante installée dans un pouf confortable avec son ordinateur portable pour réviser sur Hiboss"
                    width={1200}
                    height={900}
                    referrerPolicy="no-referrer"
                    decoding="sync"
                    fetchPriority="high"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover object-center select-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Clean 3-Column Steps Strip (Matching Top Band of Reference Design) */}
          <div className="bg-[#F8FAFC] py-9">
            <div className="mx-auto grid max-w-5xl grid-cols-3 gap-10 px-[clamp(1rem,4vw,3.5rem)] text-center">
              {introSteps.map((step) => (
                <div key={step.title} className="flex flex-col items-center">
                  <h2 className="font-display text-base font-bold text-[#0284C7] sm:text-lg">
                    {step.title}
                  </h2>
                  <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-[#64748B] sm:text-[13px]">
                    {step.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <HomeHowItWorksCarousel
        classesCount={classes.length}
        coursesCount={publicCourses.length}
        onNavigateSection={onNavigateSection}
      />

      <HomeCoursesSection
        classes={classes}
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
          coursesCount={publicCourses.length}
          onNavigateSection={onNavigateSection}
          onNavigatePage={onNavigatePage}
          onOpenAuth={onOpenAuth}
        />
      </div>
    </>
  );
}
