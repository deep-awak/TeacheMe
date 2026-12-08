import { ArrowLeft, BookOpen } from 'lucide-react';
import { BrandMark, Button } from '@/components/ui';
import { publicAsset } from '@/lib/publicAsset';

const storysetCollabImg = publicAsset('assets/images/storyset/storyset_online_collab_1796713492681.webp');

export function CourseCatalogHeader({
  courseCount, onBackHome, onLogin,
}: {
  courseCount: number;
  onBackHome: () => void;
  onLogin: () => void;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onBackHome} className="rounded-full">
            <ArrowLeft className="h-4 w-4" />
            <span>Accueil</span>
          </Button>
          <Button type="button" size="sm" onClick={onLogin} className="rounded-full">
            Se connecter
          </Button>
        </div>
      </header>
      <section className="border-b border-border/60 bg-background px-5 py-10 pb-16 sm:px-8 lg:px-10 lg:py-14 lg:pb-20">
        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C43914]">Bibliothèque TeachMe</p>
            <h1 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Tous les cours
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Explorez les cours publics par classe ou matière, puis ouvrez une leçon pour apprendre à votre rythme.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E]">
              <BookOpen className="h-4 w-4" />
              {courseCount} {courseCount > 1 ? 'cours disponibles' : 'cours disponible'}
            </p>
          </div>
          <div className="flex items-center justify-center">
            <img
              src={storysetCollabImg}
              alt="Illustration d’élèves explorant des cours en ligne"
              width={1200}
              height={675}
              fetchPriority="high"
              className="w-full max-w-xl object-contain"
            />
          </div>
        </div>
      </section>
    </>
  );
}
