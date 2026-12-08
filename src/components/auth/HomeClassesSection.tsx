import { useState } from 'react';
import { ArrowUpRight, BookOpen, Calculator, GraduationCap } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course, SchoolClass } from '@/shared';
import { Button, ErrorState } from '@/components/ui';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';
import { publicAsset } from '@/lib/publicAsset';

type Props = {
  classes: SchoolClass[];
  publicCourses: Course[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedClassId: string | null;
  onSelectClass: (id: string | null) => void;
};

type LevelVisual = {
  subtitle: string;
  cardBgClass: string;
  imageSrc: string;
  imageAlt: string;
  icon: typeof GraduationCap;
};

const LEVEL_VISUALS: Record<string, LevelVisual> = {
  lycee: {
    subtitle: 'Préparation au baccalauréat',
    cardBgClass: 'bg-[#C5F08A]',
    imageSrc: publicAsset('assets/images/classes/level-lycee.jpg'),
    imageAlt: 'Lycéens collaborant avec un ordinateur portable et des cahiers de physique',
    icon: GraduationCap,
  },
  college: {
    subtitle: 'Approfondissement et méthode',
    cardBgClass: 'bg-[#FF9E64]',
    imageSrc: publicAsset('assets/images/classes/level-college.jpg'),
    imageAlt: 'Collégiens révisant ensemble les mathématiques avec un compas et une tablette',
    icon: Calculator,
  },
  primaire: {
    subtitle: 'Bases solides et lecture',
    cardBgClass: 'bg-[#BBD8FA]',
    imageSrc: publicAsset('assets/images/classes/level-primaire.jpg'),
    imageAlt: 'Élèves du primaire lisant un livre illustré et comptant avec des cubes colorés',
    icon: BookOpen,
  },
};

const LEVEL_ORDER: Record<string, number> = {
  lycee: 0,
  college: 1,
  primaire: 2,
};

function normalizeLevel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function HomeClassesSection({
  classes,
  publicCourses,
  loading,
  error,
  onRetry,
  selectedClassId,
  onSelectClass,
}: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const classGroups = Array.from(
    classes.reduce((groups, schoolClass) => {
      const group = groups.get(schoolClass.niveau) ?? [];
      group.push(schoolClass);
      groups.set(schoolClass.niveau, group);
      return groups;
    }, new Map<string, SchoolClass[]>()),
  ).sort(([levelA], [levelB]) => {
    const orderA = LEVEL_ORDER[normalizeLevel(levelA)] ?? 99;
    const orderB = LEVEL_ORDER[normalizeLevel(levelB)] ?? 99;
    return orderA - orderB;
  });

  const handleExploreLevel = (levelClasses: SchoolClass[], index: number) => {
    setActiveIndex(index);
    const preferredClass =
      levelClasses.find((schoolClass) =>
        publicCourses.some((course) => course.classeId === schoolClass.id),
      ) ?? levelClasses[0];

    onSelectClass(preferredClass?.id ?? null);
    document.getElementById('cours-publics')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="classes"
      className="relative scroll-mt-20 overflow-hidden bg-white px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
    >
      {/* Continuous dotted road continuing from Comment fonctionne (x=220) toward Cours publics (x=1280) */}
      <SectionRoadPath
        desktopViewBox="0 0 1440 620"
        desktopPath="M 220 0 C 260 65, 620 28, 1020 75 C 1185 95, 1265 185, 1200 245 C 1140 298, 1055 225, 1115 168 C 1180 108, 1365 185, 1365 390 C 1365 505, 1315 565, 1280 620"
        mobileViewBox="0 0 400 900"
        mobilePath="M 70 0 C 110 120, 360 175, 360 440 C 360 680, 345 790, 330 900"
        exitPercentDesktop={88.89}
        strokeOpacity={0.38}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl">
        {/* Left-aligned Z-pattern section header */}
        <div className="max-w-xl text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
            Du primaire au lycée
          </p>
          <h2 className="mt-3 text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.6rem]">
            Les classes TeachMe
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            Choisissez votre niveau lors de l’inscription pour rejoindre le bon espace d’apprentissage.
          </p>
        </div>

        {loading ? (
          <p className="mt-8 text-left text-sm text-muted-foreground">Chargement des classes...</p>
        ) : error ? (
          <div className="mt-8">
            <ErrorState message={error} onRetry={onRetry} />
          </div>
        ) : classGroups.length === 0 ? (
          <p className="mt-8 text-left text-sm text-muted-foreground">
            Aucune classe n’est disponible pour le moment.
          </p>
        ) : (
          <>
            <div className="mt-9 grid gap-5 md:grid-cols-3 lg:mt-10 lg:gap-6">
              {classGroups.map(([level, levelClasses], index) => {
                const normalized = normalizeLevel(level);
                const visual = LEVEL_VISUALS[normalized];
                const LevelIcon = visual?.icon ?? BookOpen;
                const cardBgClass = visual?.cardBgClass ?? 'bg-[#F5F6F8]';
                const subtitle = visual?.subtitle ?? 'Parcours scolaire';
                const isInvertedLayout = index % 3 === 1;
                const isSelectedLevel =
                  selectedClassId !== null &&
                  levelClasses.some((schoolClass) => schoolClass.id === selectedClassId);
                const firstClassName = levelClasses[0]?.nom;
                const lastClassName = levelClasses[levelClasses.length - 1]?.nom;
                const rangeSummary =
                  levelClasses.length > 1
                    ? `${levelClasses.length} classes · ${firstClassName} à ${lastClassName}`
                    : `${levelClasses.length} classe · ${firstClassName}`;

                const imageFailed = Boolean(imageErrors[level]) || !visual?.imageSrc;

                const imageFrame = (
                  <div className="aspect-[4/3] min-w-0 flex-1 max-w-[215px] overflow-hidden rounded-2xl bg-white/45 shadow-sm">
                    {imageFailed ? (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-white/60 p-4 text-center text-[#1E2430]">
                        <LevelIcon className="h-8 w-8" />
                        <span className="text-xs font-semibold">{level}</span>
                      </div>
                    ) : (
                      <img
                        src={visual.imageSrc}
                        alt={visual.imageAlt}
                        width={960}
                        height={720}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({ ...prev, [level]: true }))
                        }
                        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                );

                const actionButton = (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Explorer les cours de ${level}`}
                    onClick={() => handleExploreLevel(levelClasses, index)}
                    className="border-transparent bg-white text-[#1E2430] shadow-sm hover:bg-[#1E2430] hover:text-white"
                  >
                    <span>Explorer</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                );

                const levelTextBlock = (
                  <div className="text-left">
                    <p className="text-xs font-semibold text-[#1E2430]/75">
                      {subtitle}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-[#1E2430] sm:text-[1.65rem]">
                      {level}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-[#1E2430]/80">
                      {rangeSummary}
                    </p>
                  </div>
                );

                return (
                  <motion.article
                    key={level}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.06 }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`group flex min-h-[296px] flex-col justify-between gap-5 rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-7 ${cardBgClass} ${
                      isSelectedLevel ? 'ring-2 ring-[#1E2430] ring-offset-2' : ''
                    }`}
                  >
                    {isInvertedLayout ? (
                      <>
                        {levelTextBlock}
                        <div className="flex items-end justify-between gap-4">
                          <div className="shrink-0">{actionButton}</div>
                          {imageFrame}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-4">
                          <div className="shrink-0">{actionButton}</div>
                          {imageFrame}
                        </div>
                        {levelTextBlock}
                      </>
                    )}
                  </motion.article>
                );
              })}
            </div>

            {classGroups.length > 1 && (
              <div
                aria-hidden="true"
                className="mt-8 hidden h-1.5 w-full overflow-hidden rounded-full bg-[#EFF1F5] md:block"
              >
                <div
                  className="h-full rounded-full bg-[#1E2430] transition-transform duration-300 ease-out"
                  style={{
                    width: `${100 / classGroups.length}%`,
                    transform: `translateX(${Math.min(activeIndex, classGroups.length - 1) * 100}%)`,
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
