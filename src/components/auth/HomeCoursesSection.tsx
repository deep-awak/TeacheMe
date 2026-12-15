import { ArrowRight, BookOpen, Calculator, CircleHelp, FlaskConical, PieChart, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course } from '@/shared';
import { Button, ErrorState } from '@/components/ui';
import { SectionRoadPath } from '@/components/auth/SectionRoadPath';

type Props = {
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
    card: 'bg-[#0284C7] text-white shadow-[0_22px_45px_-24px_rgba(14,165,233,0.52)] hover:bg-[#0369A1]',
    badge: 'bg-white text-[#0284C7]',
    meta: 'text-[#FEF08A]',
    title: 'text-white',
    desc: 'text-white/95',
  },
  {
    card: 'border border-[#DCE8F5] bg-white text-[#0F172A] shadow-[0_18px_40px_-28px_rgba(15,23,42,0.16)] hover:border-[#0EA5E9]',
    badge: 'bg-[#E0F2FE] text-[#0284C7]',
    meta: 'text-[#0369A1]',
    title: 'text-[#0F172A]',
    desc: 'text-[#475569]',
  },
  {
    card: 'border border-[#FDE68A] bg-[#FEF3C7] text-[#0F172A] hover:border-[#F59E0B] hover:bg-[#FDE68A]/75',
    badge: 'bg-[#F59E0B] text-[#0F172A]',
    meta: 'text-[#92400E]',
    title: 'text-[#0F172A]',
    desc: 'text-[#4A3E24]',
  },
  {
    card: 'bg-[#0F172A] text-white shadow-[0_22px_45px_-24px_rgba(15,23,42,0.45)] hover:bg-[#1E293B]',
    badge: 'bg-[#38BDF8] text-[#0F172A]',
    meta: 'text-[#7DD3FC]',
    title: 'text-white',
    desc: 'text-white/85',
  },
];

export function HomeCoursesSection({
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

  return (
    <section
      id="cours-publics"
      className="relative scroll-mt-20 overflow-hidden bg-white px-4 py-14 sm:px-8 sm:py-16 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-20"
    >
      <SectionRoadPath
        desktopViewBox="0 0 1440 620"
        desktopPath="M 1280 0 C 1220 125, 1010 95, 820 145 C 625 198, 560 355, 455 470 C 375 558, 265 565, 220 620"
        exitPercentDesktop={15.28}
        strokeColor="#0EA5E9"
        strokeOpacity={0.24}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-14">
          {/* Left column: editorial intro & primary action */}
          <div className="flex flex-col items-start text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
              Accès libre · Sans inscription
            </p>
            <h2 className="mt-2.5 max-w-md text-balance font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.65rem]">
              Des cours{' '}
              <span className="text-[#0284C7]">clairs et concrets</span>{' '}
              accessibles à tous
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#475569] sm:text-base">
              Les cours sélectionnés et publiés par l’équipe Hiboss sont consultables gratuitement. Ouvre une fiche pour réviser dès maintenant.
            </p>

            {selectedClassId && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5 text-sm">
                <span className="font-semibold text-[#0284C7]">
                  Classe filtrée : {selectedClassName ?? 'Classe'}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <Button
                  type="button"
                  variant="link"
                  onClick={() => onSelectClass(null)}
                  className="h-auto px-0 text-[#475569] hover:text-[#0284C7]"
                >
                  Afficher toutes les classes
                </Button>
              </div>
            )}

            <div className="mt-7 w-full sm:w-auto lg:mt-9">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection('catalog')}
                className="min-h-12 w-full rounded-xl bg-[#0284C7] px-6 font-semibold text-white hover:bg-[#0369A1] sm:w-auto"
              >
                Voir tous les cours
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Right column: 2x2 chromatic interactive bento grid */}
          <div>
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-48 animate-pulse rounded-3xl bg-[#EFF6FF]" />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={onRetry} />
            ) : courses.length === 0 ? (
              <div className="rounded-3xl border border-[#DCE8F5] bg-[#F7FBFF] p-8 text-left">
                <p className="font-display text-lg font-bold text-[#0F172A]">
                  Catalogue en préparation
                </p>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Aucun cours public n’est publié pour le moment. Revenez bientôt pour découvrir les prochaines leçons.
                </p>
              </div>
            ) : visiblePublicCourses.length === 0 ? (
              <div className="rounded-3xl border border-[#DCE8F5] bg-[#F7FBFF] p-8 text-left">
                <p className="font-display text-lg font-bold text-[#0F172A]">
                  Aucun cours trouvé pour {selectedClassName ?? 'cette classe'}
                </p>
                <p className="mt-1.5 text-sm text-[#475569]">
                  Réinitialisez le filtre pour parcourir les autres matières disponibles.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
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
                        className={`group flex h-full min-h-[208px] w-full flex-col justify-between rounded-3xl p-5 text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] sm:p-6 ${theme.card}`}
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
                          <h3 className={`font-display text-lg font-bold leading-snug sm:text-[1.15rem] ${theme.title}`}>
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
