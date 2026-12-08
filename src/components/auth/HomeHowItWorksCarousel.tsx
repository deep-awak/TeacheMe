import { Award, FolderOpen, UsersRound, Video } from 'lucide-react';
import { cn } from 'cn';

type StepCard = {
  number: string;
  title: string;
  text: string;
  icon: typeof UsersRound;
  blobClass: string;
  stepOffsetClass: string;
};

const HOW_IT_WORKS_STEPS: StepCard[] = [
  {
    number: '01',
    title: 'Rejoindre la communauté',
    text: 'Créez un compte sécurisé, validez votre profil et rejoignez votre classe ainsi que votre groupe d’entraide.',
    icon: UsersRound,
    blobClass: 'bg-[#93C5FD]/65',
    stepOffsetClass: 'lg:mt-28',
  },
  {
    number: '02',
    title: 'Explorer les ressources Drive',
    text: 'Organisez vos cours, exercices, livres et audios dans votre espace Drive privé ou partagez-les avec votre classe.',
    icon: FolderOpen,
    blobClass: 'bg-[#C43914]/75',
    stepOffsetClass: 'lg:mt-[4.75rem]',
  },
  {
    number: '03',
    title: 'Apprendre ensemble en direct',
    text: 'Participez à des sessions vidéo collaboratives, quiz et concours pour réviser et partager vos connaissances.',
    icon: Video,
    blobClass: 'bg-[#F59E0B]/75',
    stepOffsetClass: 'lg:mt-9',
  },
  {
    number: '04',
    title: 'Suivre vos progrès',
    text: 'Consultez l’évolution de vos moyennes, accédez à vos bulletins sécurisés et obtenez des badges de réussite.',
    icon: Award,
    blobClass: 'bg-[#F472B6]/65',
    stepOffsetClass: 'lg:mt-0',
  },
];

export function HomeHowItWorksCarousel() {
  return (
    <section
      id="fonctionnement"
      className="relative scroll-mt-20 overflow-hidden bg-background py-14 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:py-16"
    >
      {/* Looping dotted trail behind the staggered cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 620"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      >
        <path
          d="M -20 390 C 170 410, 320 550, 620 568 C 885 582, 1085 505, 1110 315 C 1135 140, 1020 58, 915 102 C 830 138, 875 228, 995 208 C 1135 184, 1320 120, 1460 285"
          fill="none"
          stroke="#C43914"
          strokeOpacity="0.42"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1.5 9"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Subtle vertical dotted connector for mobile/tablet */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 800"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full lg:hidden"
      >
        <path
          d="M 360 120 C 390 260, 20 380, 40 520 C 55 640, 360 690, 340 790"
          fill="none"
          stroke="#C43914"
          strokeOpacity="0.32"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="1.5 8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="max-w-xl text-left">
          <h2 className="text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
            Comment fonctionne TeachMe ?
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            Un espace pensé pour faciliter les échanges, classer vos ressources et rendre l’apprentissage plus collectif.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-4 sm:grid-cols-2 sm:gap-5 lg:mt-4 lg:grid-cols-4 lg:gap-6">
          {HOW_IT_WORKS_STEPS.map(({ number, title, text, icon: Icon, blobClass, stepOffsetClass }) => (
            <article
              key={number}
              className={cn(
                'group flex flex-col rounded-2xl border border-[#ECE7E0]/90 bg-white p-6 shadow-[0_18px_46px_-22px_rgba(30,36,48,0.16)] transition-transform duration-200 hover:-translate-y-1 sm:p-7',
                stepOffsetClass,
              )}
            >
              <div className="relative inline-flex h-12 w-12 items-center justify-start">
                <span
                  aria-hidden="true"
                  className={cn('absolute top-0 right-0.5 h-7 w-7 rounded-full transition-transform duration-200 group-hover:scale-110', blobClass)}
                />
                <Icon className="relative z-10 h-9 w-9 text-[#1D4ED8]" strokeWidth={1.75} />
              </div>

              <h3 className="mt-5 font-display text-base font-bold leading-snug text-[#1E2430] sm:text-[1.0625rem]">
                {title}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
