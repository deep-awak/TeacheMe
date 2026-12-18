import { ArrowRight, BookOpen, Calculator, CircleHelp, FlaskConical, PieChart, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course, SchoolClass } from '@/shared';
import { Button, ErrorState } from '@/components/ui';
import { cn } from 'cn';

type Props = {
  classes?: SchoolClass[];
  courses: Course[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedClassId: string | null;
  selectedClassName?: string;
  onSelectClass: (id: string | null) => void;
  onOpenCourse: (id: string) => void;
  onNavigateSection: (section: string) => void;
};

function resolveCourseIcon(course: Course) {
  const haystack = `${course.matiere} ${course.illustration ?? ''}`.toLocaleLowerCase('fr');
  if (course.illustration === 'fractions') return PieChart;
  if (/math|kajy|calcul|geometr|algebre|equations/.test(haystack)) return Calculator;
  if (/physique|chimie|svt|science|biolog|mouvement/.test(haystack)) return FlaskConical;
  if (/francais|anglais|langue|lecture|histoire/.test(haystack)) return BookOpen;
  return CircleHelp;
}

const COURSE_THEMES = [
  {
    card: 'bg-[#0284C7] text-white shadow-[0_18px_40px_-24px_rgba(14,165,233,0.45)] hover:bg-[#0369A1]',
    badge: 'bg-white text-[#0284C7]',
    meta: 'text-[#FEF08A]',
    title: 'text-white',
    desc: 'text-white/95',
  },
  {
    card: 'bg-white text-[#0F172A] shadow-[0_14px_36px_-22px_rgba(14,165,233,0.22)]',
    badge: 'bg-[#E0F2FE] text-[#0284C7]',
    meta: 'text-[#0369A1]',
    title: 'text-[#0F172A]',
    desc: 'text-[#475569]',
  },
  {
    card: 'bg-[#FEF3C7] text-[#0F172A] hover:bg-[#FDE68A]/85',
    badge: 'bg-[#F59E0B] text-[#0F172A]',
    meta: 'text-[#92400E]',
    title: 'text-[#0F172A]',
    desc: 'text-[#4A3E24]',
  },
  {
    card: 'bg-[#E0F2FE] text-[#0F172A] hover:bg-[#BAE6FD]/80',
    badge: 'bg-white text-[#0284C7]',
    meta: 'text-[#0369A1]',
    title: 'text-[#0F172A]',
    desc: 'text-[#334155]',
  },
];

export function HomeCoursesSection({
  classes = [],
  courses,
  loading,
  error,
  onRetry,
  selectedClassId,
  selectedClassName,
  onSelectClass,
  onOpenCourse,
  onNavigateSection,
}: Props) {
  const filteredCourses = selectedClassId
    ? courses.filter((course) => course.classeId === selectedClassId)
    : courses;
  const visiblePublicCourses = filteredCourses.slice(0, 4);

  const classesWithCourses = classes.filter((schoolClass) =>
    courses.some((course) => course.classeId === schoolClass.id),
  );
  const filterClasses = classesWithCourses.length > 0 ? classesWithCourses : classes;

  return (
    <section
      id="cours-publics"
      className="relative scroll-mt-20 bg-[#F7FBFF] px-[clamp(1rem,4vw,3.5rem)] py-16 sm:py-20 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:py-24"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-14">
          {/* Left column: editorial intro & class filter */}
          <div className="flex flex-col items-start text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7]">
              Accès libre · Sans inscription
            </p>
            <h2 className="mt-3 max-w-md text-balance font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold tracking-tight text-[#0F172A]">
              Des cours{' '}
              <span className="text-[#0284C7]">clairs et concrets</span>{' '}
              accessibles à tous
            </h2>
            <p className="mt-4 max-w-md text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-[#475569]">
              Les cours sélectionnés et publiés par l’équipe Hiboss sont consultables gratuitement. Choisis une classe ou ouvre une fiche pour réviser dès maintenant.
            </p>

            {filterClasses.length > 0 && (
              <div
                role="group"
                aria-label="Filtrer les cours par classe"
                className="mt-6 flex max-w-md flex-wrap gap-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectClass(null)}
                  aria-pressed={selectedClassId === null}
                  className={cn(
                    'min-h-9 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
                    selectedClassId === null
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-white text-[#475569] hover:text-[#0284C7]',
                  )}
                >
                  Toutes les classes
                </button>
                {filterClasses.slice(0, 6).map((schoolClass) => {
                  const isActive = selectedClassId === schoolClass.id;
                  return (
                    <button
                      key={schoolClass.id}
                      type="button"
                      onClick={() => onSelectClass(isActive ? null : schoolClass.id)}
                      aria-pressed={isActive}
                      className={cn(
                        'min-h-9 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
                        isActive
                          ? 'bg-[#0284C7] text-white'
                          : 'bg-white text-[#475569] hover:text-[#0284C7]',
                      )}
                    >
                      {schoolClass.nom}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-7 w-full sm:w-auto lg:mt-8">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection('catalog')}
                className="min-h-12 mx-auto w-full max-w-[360px] rounded-full bg-[#0284C7] px-7 py-3 font-semibold text-white shadow-[0_14px_30px_-10px_rgba(2,132,199,0.45)] hover:bg-[#0369A1] sm:w-auto sm:min-w-[190px]"
              >
                <span>Voir tous les cours</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            </div>
          </div>

          {/* Right column: borderless 2x2 chromatic bento grid */}
          <div>
            {loading ? (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[clamp(1rem,2.5vw,2rem)]">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-48 animate-pulse rounded-3xl bg-white" />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={onRetry} />
            ) : courses.length === 0 ? (
              <div className="rounded-3xl bg-white p-8 text-left">
                <p className="font-display text-lg font-bold text-[#0F172A]">
                  Catalogue en préparation
                </p>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Aucun cours public n’est publié pour le moment. Revenez bientôt pour découvrir les prochaines leçons.
                </p>
              </div>
            ) : visiblePublicCourses.length === 0 ? (
              <div className="rounded-3xl bg-white p-8 text-left">
                <p className="font-display text-lg font-bold text-[#0F172A]">
                  Aucun cours trouvé pour {selectedClassName ?? 'cette classe'}
                </p>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Réinitialisez le filtre pour parcourir les autres matières disponibles.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[clamp(1rem,2.5vw,2rem)]">
                {visiblePublicCourses.map((course, index) => {
                  const CourseIcon = resolveCourseIcon(course);
                  const theme = COURSE_THEMES[index % COURSE_THEMES.length];

                  return (
                    <motion.div
                      key={course.id}
                      layout
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.05 }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id)}
                        className={`group flex h-full min-h-[208px] w-full cursor-pointer flex-col justify-between rounded-3xl p-5 text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] sm:p-6 ${theme.card}`}
                      >
                        <div className="flex w-full items-start justify-between gap-3">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${theme.badge}`}
                          >
                            <CourseIcon className="h-5 w-5" />
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.meta}`}
                          >
                            {course.videoId && <Play className="h-3 w-3 fill-current" aria-hidden="true" />}
                            <span>{course.matiere}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.classeNom}</span>
                          </span>
                        </div>

                        <div className="mt-6">
                          <h3 className={`font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold leading-snug ${theme.title}`}>
                            {course.titre}
                          </h3>
                          <p className={`mt-2 line-clamp-2 text-sm leading-relaxed ${theme.desc}`}>
                            {course.description}
                          </p>
                        </div>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
