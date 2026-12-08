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
      className="relative scroll-mt-20 overflow-hidden bg-white px-5 py-14 sm:px-8 lg:flex lg:min-h-[calc(100svh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-16"
    >
      <SectionRoadPath
        desktopViewBox="0 0 1440 620"
        desktopPath="M 1280 0 C 1220 125, 1010 95, 820 145 C 625 198, 560 355, 455 470 C 375 558, 265 565, 220 620"
        mobileViewBox="0 0 400 800"
        mobilePath="M 330 0 C 295 160, 85 320, 55 520 C 38 640, 55 725, 70 800"
        exitPercentDesktop={15.28}
        strokeOpacity={0.34}
      />
      <div className="relative z-10 mx-auto w-full max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:items-center lg:gap-14">
          {/* Left column: left-aligned eyebrow, headline, description, filter state, and primary CTA button */}
          <div className="flex flex-col items-start text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">
              Accès libre
            </p>
            <h2 className="mt-3 max-w-md text-balance font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#1E2430] sm:text-4xl lg:text-[2.55rem]">
              Cours accessibles à tous
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Les cours sélectionnés et publiés par l’équipe TeachMe sont consultables sans compte. Cliquez sur une carte pour ouvrir sa page de cours.
            </p>

            {selectedClassId && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5 text-sm">
                <span className="font-semibold text-[#A82E0E]">
                  Classe : {selectedClassName ?? 'Classe'}
                </span>
                <span aria-hidden="true" className="text-border">·</span>
                <Button
                  type="button"
                  variant="link"
                  onClick={() => onSelectClass(null)}
                  className="h-auto px-0 text-muted-foreground hover:text-[#A82E0E]"
                >
                  Toutes les classes
                </Button>
              </div>
            )}

            <div className="mt-8 lg:mt-10">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection('catalog')}
              >
                Voir tous les cours
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Right column: 2x2 grid with featured first card and clean neutral surface cards */}
          <div>
            {loading ? (
              <p className="text-left text-sm text-muted-foreground">Chargement des cours...</p>
            ) : error ? (
              <ErrorState message={error} onRetry={onRetry} />
            ) : courses.length === 0 ? (
              <p className="text-left text-sm text-muted-foreground">
                Aucun cours public n’est publié pour le moment. Revenez bientôt.
              </p>
            ) : visiblePublicCourses.length === 0 ? (
              <p className="text-left text-sm text-muted-foreground">
                Aucun cours public n’est encore proposé en {selectedClassName ?? 'cette classe'}.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                {visiblePublicCourses.map((course, index) => {
                  const CourseIcon = resolveCourseIcon(course);
                  const isFeatured = index === 0;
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
                        className={`group flex h-full min-h-[210px] w-full flex-col justify-between rounded-2xl p-6 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-7 ${
                          isFeatured
                            ? 'bg-[#C43914] text-white shadow-[0_22px_45px_-26px_rgba(196,57,20,0.55)] hover:bg-[#B33210]'
                            : 'border border-transparent bg-[#F5F6F8] text-[#1E2430] hover:border-[#E2E6ED] hover:bg-[#EFF1F5]'
                        }`}
                      >
                        <div className="flex w-full items-start justify-between gap-3">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 ${
                              isFeatured
                                ? 'bg-white text-[#C43914]'
                                : 'bg-[#C43914] text-white'
                            }`}
                          >
                            <CourseIcon className="h-5 w-5" />
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                              isFeatured ? 'text-white/80' : 'text-muted-foreground'
                            }`}
                          >
                            {course.videoId && <Play className="h-3 w-3 fill-current" aria-hidden="true" />}
                            <span>{course.matiere} · {course.classeNom}</span>
                          </span>
                        </div>

                        <div className="mt-7">
                          <h3
                            className={`font-display text-lg font-bold leading-snug sm:text-[1.15rem] ${
                              isFeatured ? 'text-white' : 'text-[#1E2430]'
                            }`}
                          >
                            {course.titre}
                          </h3>
                          <p
                            className={`mt-2 line-clamp-2 text-sm leading-relaxed ${
                              isFeatured ? 'text-white/85' : 'text-muted-foreground'
                            }`}
                          >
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

