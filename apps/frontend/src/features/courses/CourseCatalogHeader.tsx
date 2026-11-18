import { ArrowLeft, BookOpen } from 'lucide-react';
import { BrandMark } from '../../components/ui/BrandMark';

export function CourseCatalogHeader({
  courseCount, onBackHome, onLogin,
}: {
  courseCount: number;
  onBackHome: () => void;
  onLogin: () => void;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#E7E3DD] bg-white px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <button type="button" onClick={onBackHome} className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DD] px-3 py-2 text-xs font-semibold text-[#525C6E] transition hover:border-[#C43914] hover:text-[#A82E0E] sm:px-4 sm:text-sm"><ArrowLeft className="h-4 w-4" /><span>Accueil</span></button>
          <button type="button" onClick={onLogin} className="rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#A82E0E] sm:text-sm">Se connecter</button>
        </div>
      </header>
      <section className="relative isolate flex min-h-[300px] items-center overflow-hidden bg-[#C43914] px-5 py-12 text-white sm:px-8 sm:py-16 lg:min-h-[340px] lg:px-10">
        <img src="/images/online-collaboration.webp" alt="" aria-hidden="true" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#C43914]/75 to-[#1E2430]/35" />
        <div className="relative mx-auto w-full max-w-7xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Bibliothèque TeachMe</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">Tous les cours</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">Explorez les cours publics par classe ou matière, puis ouvrez une leçon pour apprendre à votre rythme.</p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white"><BookOpen className="h-4 w-4" />{courseCount} {courseCount > 1 ? 'cours disponibles' : 'cours disponible'}</p>
        </div>
      </section>
    </>
  );
}
