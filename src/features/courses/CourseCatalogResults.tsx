import { ArrowRight, Calculator, FlaskConical, GraduationCap, PieChart, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, CardContent, EmptyState, ErrorState, LoadMoreButton } from '@/components/ui';

const isValidVideoId = (value: string | undefined) => Boolean(value && /^[A-Za-z0-9_-]{11}$/.test(value));

export function CourseCatalogResults({
  courses, loading, error, onRetry, onOpenCourse, hasMore, loadingMore, onLoadMore,
}: {
  courses: Course[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenCourse: (id: string) => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}) {
  if (loading) {
    return (
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-80 animate-pulse rounded-3xl border border-border bg-card" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="mt-8">
        <ErrorState message={error} onRetry={onRetry} />
      </div>
    );
  }
  if (courses.length === 0) {
    return (
      <div className="mt-5">
        <EmptyState
          title="Aucun cours trouvé"
          message="Essayez une autre recherche ou effacez les filtres."
        />
      </div>
    );
  }
  return (
    <>
      <div className="mt-5 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course, index) => {
          const videoId = isValidVideoId(course.videoId) ? course.videoId : null;
          const CourseIcon = course.illustration === 'fractions'
            ? PieChart
            : course.illustration === 'equations'
              ? Calculator
              : course.illustration === 'mouvement'
                ? FlaskConical
                : GraduationCap;
          return (
            <motion.div
              key={course.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.04 }}
            >
              <Card className="gap-0 rounded-3xl py-0 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-shadow hover:shadow-[0_24px_55px_-34px_rgba(30,36,48,0.42)]">
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  aria-label={`Ouvrir le cours : ${course.titre}`}
                  className="group relative block aspect-video w-full overflow-hidden bg-[#FDF2EE] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <CourseIcon className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
                  {videoId && (
                    <img
                      src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true; }}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/65 via-transparent to-[#1E2430]/10" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                    {course.classeNom} · {course.matiere}
                  </span>
                  {videoId && (
                    <span className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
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
      <div className="mt-8">
        <LoadMoreButton
          hasNextPage={hasMore}
          isFetching={loadingMore}
          onLoadMore={onLoadMore}
          label="Charger plus de cours"
        />
      </div>
    </>
  );
}

