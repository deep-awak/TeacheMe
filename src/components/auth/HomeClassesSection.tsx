import { useState } from 'react';
import { ArrowUpRight, BookOpen, Calculator, GraduationCap } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course, SchoolClass } from '@/shared';
import { Button, ErrorState } from '@/components/ui';
import { publicAsset } from '@/lib/publicAsset';
import { cn } from 'cn';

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
  accentBarClass: string;
  badgeBgClass: string;
  imageSrc: string;
  imageAlt: string;
  icon: typeof GraduationCap;
};

const LEVEL_VISUALS: Record<string, LevelVisual> = {
  lycee: {
    subtitle: 'Seconde · Première · Terminale',
    accentBarClass: 'bg-[#0EA5E9]',
    badgeBgClass: 'bg-[#E0F2FE] text-[#0284C7]',
    imageSrc: publicAsset('assets/images/classes/level-lycee.jpg'),
    imageAlt: 'Lycéens collaborant avec un ordinateur portable et des cahiers de physique',
    icon: GraduationCap,
  },
  college: {
    subtitle: '6ème · 5ème · 4ème · 3ème',
    accentBarClass: 'bg-[#F59E0B]',
    badgeBgClass: 'bg-[#FEF3C7] text-[#B45309]',
    imageSrc: publicAsset('assets/images/classes/level-college.jpg'),
    imageAlt: 'Collégiens révisant ensemble les mathématiques avec un compas et une tablette',
    icon: Calculator,
  },
  primaire: {
    subtitle: 'CP à CM2 · Bases solides',
    accentBarClass: 'bg-[#14B8A6]',
    badgeBgClass: 'bg-[#CCFBF1] text-[#0F766E]',
    imageSrc: publicAsset('assets/images/classes/level-primaire.jpg'),
    imageAlt: 'Élèves du primaire lisant un livre illustré et comptant avec des cubes colorés',
    icon: BookOpen,
  },
};

const LEVEL_ORDER: Record<string, number> = {
  college: 0,
  lycee: 1,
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
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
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

  const visibleGroups =
    activeFilter === 'ALL'
      ? classGroups
      : classGroups.filter(([level]) => level === activeFilter);

  const handleExploreLevel = (levelClasses: SchoolClass[]) => {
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
      className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#0C2748] to-[#082F49] px-4 py-14 text-white sm:px-8 sm:py-16 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-20"
    >
      {/* Subtle luminous sky-blue & solar-gold geometric dot accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-8 hidden h-28 w-28 opacity-25 lg:block"
        style={{
          backgroundImage: 'radial-gradient(circle, #38BDF8 2px, transparent 2px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-8 hidden h-24 w-24 opacity-25 lg:block"
        style={{
          backgroundImage: 'radial-gradient(circle, #FACC15 2px, transparent 2px)',
          backgroundSize: '14px 14px',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl">
        {/* Top Centered Showcase Header */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7DD3FC]">
            Programme par niveau
          </p>
          <h2 className="mt-2.5 text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[2.7rem]">
            Débloque ton niveau,{' '}
            <span className="text-[#38BDF8]">progresse à ton rythme</span>
          </h2>
          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            Sélectionne ton cycle pour filtrer les cours publics et découvrir les matières disponibles dans ta classe.
          </p>

          {/* Clean unboxed quantitative metadata bar */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#BAE6FD] tabular-nums sm:text-sm">
            <span>{classes.length} classes actives</span>
            <span aria-hidden="true">·</span>
            <span>{publicCourses.length} cours publics</span>
            <span aria-hidden="true">·</span>
            <span>Accès libre et gratuit</span>
          </div>

          {/* Interactive Filter Controls */}
          {classGroups.length > 1 && (
            <div
              role="group"
              aria-label="Filtrer par cycle scolaire"
              className="mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-white/10 p-1.5 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => setActiveFilter('ALL')}
                aria-pressed={activeFilter === 'ALL'}
                className={cn(
                  'min-h-9 rounded-xl px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm',
                  activeFilter === 'ALL'
                    ? 'bg-[#0EA5E9] text-white shadow-xs'
                    : 'text-white/85 hover:bg-white/10 hover:text-white',
                )}
              >
                Tous les niveaux
              </button>
              {classGroups.map(([level]) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setActiveFilter(level)}
                  aria-pressed={activeFilter === level}
                  className={cn(
                    'min-h-9 rounded-xl px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm',
                    activeFilter === level
                      ? 'bg-[#0EA5E9] text-white shadow-xs'
                      : 'text-white/85 hover:bg-white/10 hover:text-white',
                  )}
                >
                  {level}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic DB Content */}
        {loading ? (
          <p className="mt-10 text-center text-sm text-white/80">Chargement des classes...</p>
        ) : error ? (
          <div className="mt-8 rounded-2xl bg-white p-6 text-[#0F172A]">
            <ErrorState message={error} onRetry={onRetry} />
          </div>
        ) : classGroups.length === 0 ? (
          <p className="mt-10 text-center text-sm text-white/80">
            Aucune classe n’est disponible pour le moment.
          </p>
        ) : (
          <div
            className={cn(
              'mt-9 grid gap-5 sm:gap-6',
              visibleGroups.length === 1
                ? 'mx-auto max-w-md grid-cols-1'
                : visibleGroups.length === 2
                  ? 'mx-auto max-w-4xl md:grid-cols-2'
                  : 'md:grid-cols-3',
            )}
          >
            {visibleGroups.map(([level, levelClasses], index) => {
              const normalized = normalizeLevel(level);
              const visual = LEVEL_VISUALS[normalized];
              const LevelIcon = visual?.icon ?? BookOpen;
              const accentBarClass = visual?.accentBarClass ?? 'bg-[#0EA5E9]';
              const badgeBgClass = visual?.badgeBgClass ?? 'bg-[#E0F2FE] text-[#0284C7]';
              const subtitle = visual?.subtitle ?? 'Parcours scolaire';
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

              return (
                <motion.article
                  key={level}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.06 }}
                  className={cn(
                    'group flex flex-col overflow-hidden rounded-3xl bg-white text-[#0F172A] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:-translate-y-1',
                    isSelectedLevel ? 'ring-4 ring-[#38BDF8]' : '',
                  )}
                >
                  <div className={cn('h-1.5 w-full', accentBarClass)} aria-hidden="true" />

                  <div className="p-3.5 pb-0 sm:p-4 sm:pb-0">
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#F0F9FF]">
                      {imageFailed ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#E0F2FE] p-4 text-center text-[#0284C7]">
                          <LevelIcon className="h-9 w-9" />
                          <span className="font-display text-sm font-bold">{level}</span>
                        </div>
                      ) : (
                        <img
                          src={visual.imageSrc}
                          alt={visual.imageAlt}
                          width={960}
                          height={600}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({ ...prev, [level]: true }))
                          }
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#475569]">
                          {subtitle}
                        </span>
                        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', badgeBgClass)}>
                          <LevelIcon className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#0F172A]">
                        {level}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-[#475569] tabular-nums">
                        {rangeSummary}
                      </p>
                    </div>

                    <div className="mt-5">
                      <Button
                        type="button"
                        onClick={() => handleExploreLevel(levelClasses)}
                        aria-label={`Explorer les cours de ${level}`}
                        className="min-h-11 w-full rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1]"
                      >
                        <span>Explorer {level}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
