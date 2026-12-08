import { ArrowRight, Calculator, CircleHelp, FlaskConical, PieChart, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course } from '@/shared';
import { Button, Card, CardContent, ErrorState } from '@/components/ui';
import { publicAsset } from '@/lib/publicAsset';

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

function resolveCoursePreview(course: Course): string {
  const haystack = `${course.matiere} ${course.illustration ?? ''}`.toLocaleLowerCase('fr');
  if (/math|kajy|calcul|geometr|algebre|equations|fractions/.test(haystack)) {
    return publicAsset('assets/images/courses/course-math.webp');
  }
  if (/physique|chimie|svt|science|biolog|mouvement/.test(haystack)) {
    return publicAsset('assets/images/courses/course-science.webp');
  }
  return publicAsset('assets/images/courses/course-languages.webp');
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
  const visiblePublicCourses = selectedClassId ? courses.filter((course) => course.classeId === selectedClassId) : courses;
  return (
    <section id="cours-publics" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Accès libre</p>
            <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Cours accessibles à tous
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Les cours sélectionnés et publiés par l’équipe TeachMe sont consultables sans compte. Cliquez sur une carte pour ouvrir sa page de cours.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => onNavigateSection('catalog')}
            className="w-fit shrink-0 rounded-full border-[#F3CFC4] text-[#A82E0E] hover:-translate-y-0.5 hover:bg-[#FDF2EE]"
          >
            Voir tous les cours
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        {selectedClassId && (
          <div className="mt-6 flex flex-wrap items-center justify-start gap-3 text-sm">
            <span className="font-semibold text-[#A82E0E]">
              Classe sélectionnée : {selectedClassName ?? 'Classe'}
            </span>
            <span aria-hidden="true" className="text-border">·</span>
            <Button
              type="button"
              variant="link"
              onClick={() => onSelectClass(null)}
              className="px-0 text-muted-foreground hover:text-[#A82E0E]"
            >
              Afficher toutes les classes
            </Button>
          </div>
        )}
        {loading ? (
          <p className="mt-8 text-left text-sm text-muted-foreground">Chargement des cours...</p>
        ) : error ? (
          <div className="mt-8">
            <ErrorState message={error} onRetry={onRetry} />
          </div>
        ) : courses.length === 0 ? (
          <p className="mt-8 text-left text-sm text-muted-foreground">
            Aucun cours public n’est publié pour le moment. Revenez bientôt.
          </p>
        ) : visiblePublicCourses.length === 0 ? (
          <p className="mt-8 text-left text-sm text-muted-foreground">
            Aucun cours public n’est encore proposé en {selectedClassName ?? 'cette classe'}.
          </p>
        ) : (
          <div className="mt-10 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visiblePublicCourses.map((course, index) => {
              const CourseIcon = course.illustration === 'fractions'
                ? PieChart
                : course.illustration === 'equations'
                  ? Calculator
                  : course.illustration === 'mouvement'
                    ? FlaskConical
                    : CircleHelp;
              const fallbackImage = resolveCoursePreview(course);
              return (
                <motion.div
                  key={course.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: index * 0.05 }}
                >
                  <Card className="gap-0 overflow-hidden rounded-3xl py-0 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_24px_55px_-34px_rgba(30,36,48,0.4)]">
                    <button
                      type="button"
                      aria-label={`Ouvrir le cours : ${course.titre}`}
                      onClick={() => onOpenCourse(course.id)}
                      className="group relative block aspect-video w-full overflow-hidden border-b border-border/60 bg-[#FFF8F3] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      <CourseIcon className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 opacity-20" aria-hidden="true" />
                      <img
                        src={course.videoId ? `https://i.ytimg.com/vi/${course.videoId}/hqdefault.jpg` : fallbackImage}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        onError={(event) => {
                          if (event.currentTarget.src !== fallbackImage) {
                            event.currentTarget.src = fallbackImage;
                          } else {
                            event.currentTarget.hidden = true;
                          }
                        }}
                        className={`absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105 ${
                          course.videoId ? 'object-cover' : 'object-contain p-2'
                        }`}
                      />
                      {course.videoId && (
                        <span className="absolute bottom-3.5 right-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                    <CardContent className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">
                        {course.matiere} · {course.classeNom}
                      </p>
                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-foreground">
                        {course.titre}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{course.description}</p>
                      {course.videoCredit && (
                        <p className="mt-3 text-xs text-muted-foreground">Vidéo proposée par {course.videoCredit}</p>
                      )}
                      <Button
                        type="button"
                        variant="link"
                        onClick={() => onOpenCourse(course.id)}
                        className="mt-4 h-auto px-0 font-semibold text-[#A82E0E]"
                      >
                        Voir le cours
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

