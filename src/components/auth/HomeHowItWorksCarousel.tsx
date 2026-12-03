import { useEffect, useState } from 'react';
import { Award, BookOpen, ChevronLeft, ChevronRight, FolderOpen, UsersRound, Video } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from '@/components/ui';
import { cn } from 'cn';
import { publicAsset } from '@/lib/publicAsset';

type StepSlide = {
  number: string;
  title: string;
  text: string;
  image: string;
  imageAlt: string;
  icon: typeof UsersRound;
};

const HOW_IT_WORKS_STEPS: StepSlide[] = [
  {
    number: '01',
    title: 'Rejoindre la communauté',
    text: 'Créez un compte sécurisé, validez votre profil et rejoignez votre classe ainsi que votre groupe d’entraide.',
    image: publicAsset('assets/images/steps/step-1-join.jpg'),
    imageAlt: 'Illustration de nouveaux élèves accueillis dans la communauté TeachMe',
    icon: UsersRound,
  },
  {
    number: '02',
    title: 'Explorer les ressources Drive',
    text: 'Organisez vos cours, exercices, livres et audios dans votre espace Drive privé ou partagez-les avec votre classe.',
    image: publicAsset('assets/images/steps/step-2-explore.jpg'),
    imageAlt: 'Illustration d’élèves explorant des dossiers, livres et documents pédagogiques',
    icon: FolderOpen,
  },
  {
    number: '03',
    title: 'Apprendre ensemble en direct',
    text: 'Participez à des sessions vidéo collaboratives, quiz et concours pour réviser et partager vos connaissances.',
    image: publicAsset('assets/images/steps/step-3-collaborate.jpg'),
    imageAlt: 'Illustration d’élèves collaborant autour d’une session vidéo en direct',
    icon: Video,
  },
  {
    number: '04',
    title: 'Suivre vos progrès',
    text: 'Consultez l’évolution de vos moyennes, accédez à vos bulletins sécurisés et obtenez des badges de réussite.',
    image: publicAsset('assets/images/steps/step-4-progress.jpg'),
    imageAlt: 'Illustration d’élèves célébrant leur progression avec un graphique et une médaille',
    icon: Award,
  },
];

export function HomeHowItWorksCarousel() {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!api) return;
    const sync = () => {
      setSelectedIndex(api.selectedScrollSnap());
    };
    sync();
    api.on('select', sync);
    api.on('reInit', sync);
    return () => {
      api.off('select', sync);
      api.off('reInit', sync);
    };
  }, [api]);

  return (
    <section id="fonctionnement" className="scroll-mt-8 overflow-hidden bg-background py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            <BookOpen className="h-4 w-4" />
            <span>Simple et collaboratif</span>
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Comment fonctionne TeachMe ?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Un espace pensé pour faciliter les échanges, classer vos ressources et rendre l’apprentissage plus collectif.
          </p>
        </div>
      </div>

      <div className="relative mx-auto mt-12 max-w-[1400px]">
        <Carousel
          setApi={setApi}
          opts={{ align: 'center', loop: true }}
          className="w-full"
        >
          <CarouselContent className="-ml-4 items-stretch sm:-ml-6">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === selectedIndex;
              return (
                <CarouselItem
                  key={step.number}
                  className="basis-[84%] pl-4 sm:basis-[62%] sm:pl-6 md:basis-[50%] lg:basis-[44%]"
                >
                  <button
                    type="button"
                    onClick={() => api?.scrollTo(index)}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'group flex h-full w-full flex-col overflow-hidden rounded-3xl border text-left transition-all duration-300',
                      isActive
                        ? 'scale-100 border-border bg-white opacity-100 shadow-[0_24px_60px_-34px_rgba(30,36,48,0.28)]'
                        : 'scale-[0.95] cursor-pointer border-border/60 bg-[#EAEEF3] opacity-55 hover:opacity-80',
                    )}
                  >
                    <div
                      className={cn(
                        'relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden border-b px-4 py-3 transition-colors duration-300',
                        isActive ? 'border-border/60 bg-white' : 'border-border/40 bg-[#EAEEF3]',
                      )}
                    >
                      <img
                        src={step.image}
                        alt={step.imageAlt}
                        width={800}
                        height={597}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className={cn(
                          'h-full w-full object-contain transition-transform duration-300',
                          isActive ? 'mix-blend-multiply' : 'opacity-75 mix-blend-multiply',
                        )}
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-6 sm:p-8">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]',
                            isActive ? 'text-primary' : 'text-muted-foreground',
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          <span>Étape {step.number}</span>
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {step.text}
                      </p>
                    </div>
                  </button>
                </CarouselItem>
              );
            })}
          </CarouselContent>

          {/* Circular Prev / Next arrows flanking the centered active slide */}
          <button
            type="button"
            onClick={() => api?.scrollPrev()}
            aria-label="Étape précédente"
            className="absolute top-1/2 left-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/75 bg-white/95 text-foreground shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-white sm:left-[14%] md:left-[20%] lg:left-[24%]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => api?.scrollNext()}
            aria-label="Étape suivante"
            className="absolute top-1/2 right-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/75 bg-white/95 text-foreground shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-white sm:right-[14%] md:right-[20%] lg:right-[24%]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </Carousel>

        {/* Bottom dot indicators */}
        <div
          className="mt-8 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Sélectionner une étape"
        >
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const active = index === selectedIndex;
            return (
              <button
                key={step.number}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Étape ${step.number} : ${step.title}`}
                onClick={() => api?.scrollTo(index)}
                className={cn(
                  'h-2.5 rounded-full transition-all',
                  active ? 'w-8 bg-primary' : 'w-2.5 bg-border hover:bg-primary/40',
                )}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
