import { Award, FolderOpen, UsersRound, Video } from 'lucide-react';
import { cn } from 'cn';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';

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
    blobClass: 'bg-[#93C5FD]/75',
    stepOffsetClass: 'lg:mt-28',
  },
  {
    number: '02',
    title: 'Explorer les ressources Drive',
    text: 'Organisez vos cours, exercices, livres et audios dans votre espace Drive privé ou partagez-les avec votre classe.',
    icon: FolderOpen,
    blobClass: 'bg-[#FDBA74]/85',
    stepOffsetClass: 'lg:mt-[4.75rem]',
  },
  {
    number: '03',
    title: 'Apprendre ensemble en direct',
    text: 'Participez à des sessions vidéo collaboratives, quiz et concours pour réviser et partager vos connaissances.',
    icon: Video,
    blobClass: 'bg-[#FDE047]/80',
    stepOffsetClass: 'lg:mt-9',
  },
  {
    number: '04',
    title: 'Suivre vos progrès',
    text: 'Consultez l’évolution de vos moyennes, accédez à vos bulletins sécurisés et obtenez des badges de réussite.',
    icon: Award,
    blobClass: 'bg-[#86EFAC]/80',
    stepOffsetClass: 'lg:mt-0',
  },
];

export function HomeHowItWorksCarousel() {
  return (
    <section
      id="fonctionnement"
      className="relative scroll-mt-20 overflow-hidden bg-[#FFFDF9] py-14 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:py-16"
    >
      {/* Continuous dotted road arriving from Hero (x=1220) and descending toward Classes (x=220) */}
      <SectionRoadPath
        desktopViewBox="0 0 1440 620"
        desktopPath="M 1220 0 C 1175 130, 1035 160, 925 120 C 825 84, 865 212, 995 196 C 1155 178, 1275 335, 1110 475 C 920 605, 460 585, 250 480 C 190 450, 200 540, 220 620"
        mobileViewBox="0 0 400 800"
        mobilePath="M 330 0 C 315 120, 385 250, 210 380 C 45 500, 35 645, 70 800"
        exitPercentDesktop={15.28}
        strokeOpacity={0.4}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="max-w-xl text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
            Parcours guidé
          </p>
          <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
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
                'group flex flex-col rounded-3xl border border-[#ECE7E0]/90 bg-white p-6 shadow-[0_18px_46px_-22px_rgba(30,36,48,0.16)] transition-transform duration-200 hover:-translate-y-1 sm:p-7',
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
