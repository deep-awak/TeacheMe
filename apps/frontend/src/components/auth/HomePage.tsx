import { ArrowDown, BookOpen, UsersRound, Video } from 'lucide-react';
import { useState } from 'react';
import type { PublicPagesProps } from '@/components/auth/PublicPages';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomeClassesSection } from '@/components/auth/HomeClassesSection';
import { HomeCoursesSection } from '@/components/auth/HomeCoursesSection';
import { HomeImpactSections } from '@/components/auth/HomeImpactSections';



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

      <HomeClassesSection classes={classes} publicCourses={publicCourses} loading={classesLoading} error={classesError} onRetry={onRefreshClasses} selectedClassId={selectedClassId} onSelectClass={setSelectedClassId} />

      <HomeCoursesSection courses={publicCourses} loading={publicCoursesLoading} error={publicCoursesError} onRetry={onRefreshPublicCourses} selectedClassId={selectedClassId} selectedClassName={selectedClass?.nom} onSelectClass={setSelectedClassId} onOpenCourse={onOpenCourse} onNavigateSection={onNavigateSection} />

      <HomeImpactSections onNavigateSection={onNavigateSection} />
    </>
  );
}

