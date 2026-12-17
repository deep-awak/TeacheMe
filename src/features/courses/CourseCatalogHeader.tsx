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
            <img
              src={storysetCollabImg}
              alt="Illustration d’élèves explorant des cours en ligne"
              width={1200}
              height={675}
              fetchPriority="high"
              className="mx-auto h-auto w-full max-w-[480px] object-contain"
            />
          </div>
        </div>
      </section>
    </>
  );
}
