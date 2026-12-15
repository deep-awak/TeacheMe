import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from 'cn';
import howItWorksStudentImg from '@/assets/images/how_it_works_student_laptop_1797332322643.jpg';

type StepItem = {
  code: string;
  title: string;
  text: string;
  circleLeftClass: string;
  contentPaddingClass: string;
};

const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    code: '01',
    title: 'Choisis ta classe (6ème à Terminale)',
    text: 'Crée ton compte gratuitement et accède immédiatement aux programmes, camarades et ressources de ton niveau.',
    circleLeftClass: 'lg:left-[5.714%]',
    contentPaddingClass: 'lg:pl-[calc(5.714%+54px)]',
  },
  {
    code: '02',
    title: 'Explore tes cours & Drive organisé',
    text: 'Classe tes fiches de révision, PDF, exercices et audios dans Drive, ou consulte les cours publics sans limite.',
    circleLeftClass: 'lg:left-[10.794%]',
    contentPaddingClass: 'lg:pl-[calc(10.794%+54px)]',
  },
  {
    code: '03',
    title: 'Révise en direct avec des mentors',
    text: 'Participe aux séances vidéo et aux ateliers d’entraide pour poser tes questions en temps réel avant chaque examen.',
    circleLeftClass: 'lg:left-[10.794%]',
    contentPaddingClass: 'lg:pl-[calc(10.794%+54px)]',
  },
  {
    code: '04',
    title: 'Débloque des quiz et monte en ligue',
    text: 'Valide tes chapitres, gagne des XP chaque jour et suis tes progrès avec des bulletins clairs et motivants.',
    circleLeftClass: 'lg:left-[5.714%]',
    contentPaddingClass: 'lg:pl-[calc(5.714%+54px)]',
  },
];

export function HomeHowItWorksCarousel() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [illustrationError, setIllustrationError] = useState(false);

  return (
    <section
      id="fonctionnement"
      className="relative scroll-mt-20 overflow-hidden border-b border-[#E2ECF5] bg-white py-16 sm:py-20 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:py-24"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-6">
          {/* Left column: Editorial headline + minimalist student illustration */}
          <div className="flex flex-col items-start text-left lg:col-span-5">
            <h2 className="text-balance font-display text-3xl font-bold leading-[1.16] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.75rem]">
              Comment fonctionne
              <span className="mt-1 block text-[#0284C7]">Hiboss ?</span>
            </h2>

            <div className="mt-8 w-full max-w-[320px] sm:mt-10 sm:max-w-[380px] lg:mt-12 lg:max-w-[400px]">
              {illustrationError ? (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-3xl border border-[#DCE8F5] bg-[#F7FBFF] p-8 text-center">
                  <BookOpen className="h-10 w-10 text-[#0284C7]" />
                  <p className="font-display text-lg font-semibold text-[#0F172A]">
                    Méthode en 4 étapes
                  </p>
                </div>
              ) : (
                <img
                  src={howItWorksStudentImg}
                  alt="Illustration éditoriale d’un élève avec casque audio étudiant sur son ordinateur portable"
                  width={1024}
                  height={1024}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  onError={() => setIllustrationError(true)}
                  className="block h-auto w-full object-contain mix-blend-multiply select-none"
                />
              )}
            </div>
          </div>

          {/* Right column: Sweeping curved arc with 01–04 nodes and editorial steps */}
          <div className="relative lg:col-span-7">
            <div className="relative lg:grid lg:grid-rows-4">
              {/* Mobile vertical connecting line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-6 bottom-6 left-6 w-px bg-[#BAE6FD] lg:hidden"
              />

              {/* Desktop full-height sweeping arc extending past top & bottom section edges */}
              <svg
                aria-hidden="true"
                viewBox="0 0 700 600"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block"
              >
                <path
                  d="M -80 -150 Q 240 300 -80 750"
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity={0.7}
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const isActive = idx === activeStepIndex;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setActiveStepIndex(idx)}
                    aria-pressed={isActive}
                    className={cn(
                      'group relative flex w-full cursor-pointer items-start gap-5 rounded-2xl py-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] lg:min-h-[132px] lg:items-center lg:py-4',
                      item.contentPaddingClass,
                    )}
                  >
                    {/* Numbered circular node anchored directly on the curved arc */}
                    <span
                      className={cn(
                        'relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border font-display text-base font-medium tabular-nums transition-all duration-200 lg:absolute lg:top-1/2 lg:h-14 lg:w-14 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:text-lg',
                        item.circleLeftClass,
                        isActive
                          ? 'border-[#0284C7] bg-[#0284C7] text-white shadow-[0_10px_24px_-8px_rgba(2,132,199,0.55)]'
                          : 'border-[#7DD3FC] bg-white text-[#0F172A] group-hover:border-[#0284C7] group-hover:text-[#0284C7]',
                      )}
                    >
                      {item.code}
                    </span>

                    {/* Editorial step copy */}
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block font-display text-lg font-semibold leading-snug transition-colors sm:text-xl',
                          isActive ? 'text-[#0284C7]' : 'text-[#0F172A] group-hover:text-[#0284C7]',
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="mt-1.5 block max-w-md text-sm leading-relaxed text-[#475569]">
                        {item.text}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
