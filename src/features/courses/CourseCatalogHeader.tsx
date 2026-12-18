import { ArrowLeft, BookOpen } from 'lucide-react';
import { BrandMark, Button } from '@/components/ui';
import mobileCoursesLibraryImg from '@/assets/images/mobile_courses_library_real_1797401872355.jpg';

export function CourseCatalogHeader({
  courseCount, onBackHome, onLogin,
}: {
  courseCount: number;
  onBackHome: () => void;
  onLogin: () => void;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 overflow-x-clip border-b border-border bg-card px-[clamp(1rem,4vw,3.5rem)] py-3">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onBackHome}>
            <ArrowLeft className="h-4 w-4" />
            <span>Accueil</span>
          </Button>
          <Button type="button" size="sm" onClick={onLogin}>
            Se connecter
          </Button>
        </div>
      </header>
      <section className="border-b border-border/60 bg-background px-[clamp(1rem,4vw,3.5rem)] py-10 pb-16 lg:py-14 lg:pb-20">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0284C7]">Bibliothèque Hiboss</p>
            <h1 className="mt-3 text-balance font-display text-[clamp(1.75rem,4.5vw,3rem)] leading-tight font-bold tracking-tight text-foreground">
              Tous les cours
            </h1>
            <p className="mt-4 max-w-2xl text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
              Explorez les cours publics par classe ou matière, puis ouvrez une leçon pour apprendre à votre rythme.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0369A1]">
              <BookOpen className="h-4 w-4" />
              {courseCount} {courseCount > 1 ? 'cours disponibles' : 'cours disponible'}
            </p>
          </div>
          <div className="flex items-center justify-center">
            <div className="aspect-[4/3] w-full max-w-[500px] overflow-hidden rounded-3xl bg-[#F0F9FF] shadow-[0_24px_55px_-30px_rgba(2,132,199,0.25)]">
              <img
                src={mobileCoursesLibraryImg}
                alt="Élèves étudiant ensemble parmi les livres et supports de cours Hiboss"
                width={1200}
                height={900}
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
