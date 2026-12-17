import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { ArrowRight, ChevronRight, Sparkles } from 'lucide-react';
import mobileLoginStudentImg from '@/assets/images/mobile_login_student_hero_1797401872188.jpg';
import mobileStudyLaptopImg from '@/assets/images/mobile_study_laptop_real_1797401869902.jpg';
import mobileCoursesLibraryImg from '@/assets/images/mobile_courses_library_real_1797401872355.jpg';
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import mobileMissionCelebrateImg from '@/assets/images/mobile_mission_celebrate_real_1797401873321.jpg';
import mobileMentorSupportImg from '@/assets/images/mobile_mentor_support_real_1797401872329.jpg';
import heroHibossStudentsImg from '@/assets/images/hero_hiboss_students_1797327542634.jpg';
import { cn } from 'cn';
import type { AuthMode, PublicPage } from '@/types/navigation';

/** Durée d’auto-avance d’un slide (mode stories). 0 = auto-avance désactivée. */
const AUTO_ADVANCE_MS = 6500;

const MENTOR_MAILTO = 'mailto:contact@hiboss.mg?subject=Devenir%20mentor%20sur%20Hiboss';

type SlideId = 'hero' | 'methode' | 'cours' | 'evenements' | 'mission' | 'mentor' | 'final';

type SlideDef = {
  id: SlideId;
  badge: string;
  image: string;
  alt: string;
  imageClassName?: string;
  title: string;
  highlight: string;
  text: string;
  cta: string;
};

function SlidePhoto({
  src,
  alt,
  eager = false,
  className,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-[#E0F2FE] via-white to-[#F0F9FF]',
          className,
        )}
      >
        <Sparkles className="h-10 w-10 text-[#0284C7]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/* ── Les 7 slides de la page d’accueil mobile ────────────────────────────── */

const SLIDES: SlideDef[] = [
  {
    id: 'hero',
    badge: '6ème – Terminale',
    image: mobileLoginStudentImg,
    alt: 'Élève souriante qui découvre Hiboss sur son smartphone',
    imageClassName: 'object-top',
    title: 'Andao hiboss ee!',
    highlight: 'hiboss',
    text: 'Cours illustrés, quiz rapides et entraide en direct.',
    cta: 'Commencer',
  },
  {
    id: 'methode',
    badge: 'En 4 étapes',
    image: mobileStudyLaptopImg,
    alt: 'Deux lycéens révisant ensemble sur un ordinateur portable et leurs cahiers',
    title: 'Ta réussite simplifiée',
    highlight: 'réussite',
    text: 'Choisis ta classe, organise tes fiches sur Drive et révise en live.',
    cta: 'Suivant',
  },
  {
    id: 'cours',
    badge: '100% Gratuit',
    image: mobileCoursesLibraryImg,
    alt: 'Bureau d’étude lumineux organisé avec livres, fiches et tablette',
    title: 'Des cours clairs sans inscription',
    highlight: 'clairs',
    text: 'Consulte immédiatement nos fiches de révision sélectionnées.',
    cta: 'Explorer les cours',
  },
  {
    id: 'evenements',
    badge: 'En équipe',
    image: mobileEventsWorkshopImg,
    alt: 'Atelier interactif entre élèves et mentors autour d’une table',
    title: 'Le savoir se vit en direct',
    highlight: 'direct',
    text: 'Salons d’orientation, ateliers BEPC/Bac et défis inter-classes.',
    cta: 'Voir les événements',
  },
  {
    id: 'mission',
    badge: 'Notre mission',
    image: mobileMissionCelebrateImg,
    alt: 'Groupe d’élèves souriants avançant ensemble sur le campus',
    title: 'Une communauté qui motive',
    highlight: 'communauté',
    text: 'Fa ny fianarana lova tsara indrindra — progresse sans crainte avec tes pairs.',
    cta: 'Découvrir',
  },
  {
    id: 'mentor',
    badge: 'Contribuer',
    image: mobileMentorSupportImg,
    alt: 'Mentore souriante expliquant un exercice à une élève',
    title: 'Inspire une classe',
    highlight: 'Inspire',
    text: 'Enseignants, étudiants ou anciens : partagez vos cours ou devenez mentor.',
    cta: 'Devenir mentor',
  },
  {
    id: 'final',
    badge: 'Prêt ?',
    image: heroHibossStudentsImg,
    alt: 'Élèves d’Hiboss réunis et souriants',
    title: 'Rejoins l’aventure Hiboss',
    highlight: 'Hiboss',
    text: 'Crée ton compte gratuitement et débloque ton espace de révision.',
    cta: 'Créer un compte gratuit',
  },
];

/* ── Composant principal : carrousel plein écran façon « stories » ────────── */

export function MobileHomeCarousel({
  onNavigatePage,
  onOpenAuth,
}: {
  onNavigatePage: (page: PublicPage) => void;
  onOpenAuth: (mode: AuthMode) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);
  const pointerDownRef = useRef<{ x: number; y: number; at: number } | null>(null);

  const goTo = useCallback(
    (index: number) => {
      const target = Math.max(0, Math.min(SLIDES.length - 1, index));
      const el = scrollerRef.current;
      if (el && el.clientWidth > 0) {
        el.scrollTo({ left: target * el.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      setActiveIndex(target);
    },
    [reducedMotion],
  );

  /* Auto-avance façon stories (rAF, en pause tant que le doigt est posé) */
  useEffect(() => {
    elapsedRef.current = 0;
    if (reducedMotion || AUTO_ADVANCE_MS <= 0 || activeIndex >= SLIDES.length - 1) return;

    let frame = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      // Ignore les grosses pauses (onglet en arrière-plan) pour ne pas sauter de slide.
      if (!pausedRef.current && delta < 500) {
        elapsedRef.current += delta;
        if (elapsedRef.current >= AUTO_ADVANCE_MS) {
          elapsedRef.current = 0;
          goTo(activeIndex + 1);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [activeIndex, reducedMotion, goTo]);

  /* Zéro scroll vertical sur la page tant que le carrousel est actif */
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023.98px)');
    const sync = () => {
      document.documentElement.classList.toggle('tm-story-scroll-lock', media.matches);
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      document.documentElement.classList.remove('tm-story-scroll-lock');
    };
  }, []);

  /* Flèches du clavier (aperçu desktop / tablette) */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!window.matchMedia('(max-width: 1023.98px)').matches) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(activeIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, goTo]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth <= 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (next !== activeIndex && next >= 0 && next < SLIDES.length) {
      setActiveIndex(next);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pausedRef.current = true;
    pointerDownRef.current = { x: event.clientX, y: event.clientY, at: Date.now() };
  };

  const releasePointer = () => {
    pausedRef.current = false;
  };

  /* Tap sur les bords gauche / droite (comme les stories Instagram) */
  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    const down = pointerDownRef.current;
    if (down && (Math.abs(event.clientX - down.x) > 14 || Date.now() - down.at > 900)) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = (event.clientX - rect.left) / rect.width;
    if (ratio <= 0.28) goTo(activeIndex - 1);
    else if (ratio >= 0.72) goTo(activeIndex + 1);
  };

  const handleCta = (id: SlideId) => {
    switch (id) {
      case 'cours':
        onNavigatePage('catalog');
        return;
      case 'evenements':
        onNavigatePage('events');
        return;
      case 'mentor':
        window.location.href = MENTOR_MAILTO;
        return;
      case 'final':
        onOpenAuth('register');
        return;
      default:
        goTo(activeIndex + 1);
    }
  };

  return (
    <div
      ref={rootRef}
      onPointerDown={handlePointerDown}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onPointerLeave={releasePointer}
      onClick={handleClick}
      className="relative h-[100dvh] w-full shrink-0 overflow-hidden bg-white select-none lg:hidden"
    >
      {/* Rail horizontal plein écran avec aimantation (scroll-snap) */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="tm-story-scroller flex h-full w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
      >
        {SLIDES.map((slide, index) => {
          const highlightStart = slide.title.indexOf(slide.highlight);
          return (
            <section
              key={slide.id}
              aria-label={`Étape ${index + 1} sur ${SLIDES.length} — ${slide.badge}`}
              className="relative flex h-full w-full shrink-0 snap-start snap-always flex-col overflow-hidden bg-white"
            >
              {/* Visuel immersif — 65 % supérieurs de l’écran */}
              <div className="tm-story-photo relative shrink-0 overflow-hidden bg-[#EAF6FE]">
                <SlidePhoto
                  src={slide.image}
                  alt={slide.alt}
                  eager={index === 0}
                  className={cn('h-full w-full object-cover', slide.imageClassName ?? 'object-center')}
                />

                {/* Voile haut : lisibilité du bouton « Passer » */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0F172A]/40 via-[#0F172A]/10 to-transparent"
                />

                {/* Fondu blanc doux vers la zone de contenu */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent via-white/80 to-white"
                />

                {/* Points de progression — cliquables, en bas de chaque image */}
                <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
                  {SLIDES.map((dot, dotIndex) => (
                    <button
                      key={dot.id}
                      type="button"
                      onClick={() => goTo(dotIndex)}
                      aria-label={`Aller au slide ${dotIndex + 1} sur ${SLIDES.length}`}
                      aria-current={dotIndex === activeIndex ? 'step' : undefined}
                      className={cn(
                        'h-2 w-2 rounded-full transition-all duration-300 focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 focus-visible:outline-none',
                        dotIndex === activeIndex
                          ? 'scale-125 bg-[#0284C7] shadow-[0_0_0_3px_rgba(2,132,199,0.18)]'
                          : 'bg-[#CBD5E1] hover:bg-[#94A3B8]',
                      )}
                    />
                  ))}
                </div>

                {index < SLIDES.length - 1 && (
                  <button
                    type="button"
                    onClick={() => goTo(index + 1)}
                    aria-label="Aller au slide suivant"
                    className="absolute right-3 bottom-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#0284C7] shadow-[0_12px_26px_-12px_rgba(15,23,42,0.45)] backdrop-blur-[10px] transition-transform duration-200 hover:bg-white active:scale-95 focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Zone de contenu — 35 % inférieurs */}
              <div className="tm-story-content flex min-h-0 flex-1 flex-col justify-center px-[clamp(1rem,4vw,3.5rem)] pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-left">
                <span className="inline-flex w-fit items-center rounded-full bg-[#E0F2FE] px-3 py-1 text-[10px] font-extrabold tracking-[0.14em] text-[#0284C7] uppercase">
                  {slide.badge}
                </span>

                <h2 className="tm-story-title font-display text-balance font-extrabold tracking-tight text-[#0F172A]">
                  {highlightStart >= 0 ? (
                    <>
                      {slide.title.slice(0, highlightStart)}
                      <span className="text-[#0284C7]">
                        {slide.highlight}
                      </span>
                      {slide.title.slice(highlightStart + slide.highlight.length)}
                    </>
                  ) : (
                    slide.title
                  )}
                </h2>

                <p className="tm-story-text line-clamp-2 text-[#475569]">{slide.text}</p>

                <button
                  type="button"
                  onClick={() => handleCta(slide.id)}
                  className="tm-story-cta mt-1 inline-flex w-full max-w-[360px] items-center justify-center gap-2 rounded-[14px] bg-[#0284C7] px-6 text-sm font-bold text-white shadow-[0_16px_30px_-12px_rgba(2,132,199,0.6)] transition duration-200 hover:bg-[#0369A1] focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
                >
                  {slide.cta}
                  <ArrowRight className="h-4 w-4" />
                </button>

                {slide.id === 'final' && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="mt-0.5 min-h-10 text-center text-[13px] font-semibold text-[#64748B] transition-colors hover:text-[#0284C7] focus-visible:text-[#0284C7] focus-visible:outline-none"
                  >
                    Se connecter
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Header discret : bouton « Passer » (droite) */}
      <header className="absolute inset-x-0 top-0 z-30 flex justify-end px-4 pt-[max(0.875rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => goTo(SLIDES.length - 1)}
          className="shrink-0 rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-[10px] transition hover:bg-black/35 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          Passer
        </button>
      </header>
    </div>
  );
}
