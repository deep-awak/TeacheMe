import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { BrandMark, Button, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import type { Course } from '../../../../api_teachme/packages/shared/src';
import type { HttpClient } from '@/lib/httpClient';
import { CourseLessonContent } from '@/features/courses/CourseLessonContent';
import { CoursePlaylist } from '@/features/courses/CoursePlaylist';

type Props = {
  http: HttpClient;
  courseId: string | null;
  courses: Course[];
  loading: boolean;
  error: string | null;
  onOpenCourse: (courseId: string) => void;
  onBackToCourses: () => void;
  onRetry: () => void;
  onLogin: () => void;
};

export function CoursePlayerPage(props: Props) {
  const { http, courseId, courses, loading, error, onOpenCourse, onBackToCourses, onRetry, onLogin } = props;
  const [notesByCourse, setNotesByCourse] = useState<Record<string, string>>({});
  const cachedCourse = courses.find((item) => item.id === courseId);
  const courseQuery = useQuery({
    queryKey: ['public', 'course', courseId],
    queryFn: async () => (await http.listPublicCourses({ courseId: courseId ?? undefined, limit: 1 })).courses.items[0] ?? null,
    enabled: Boolean(courseId && !cachedCourse),
  });
  const course = cachedCourse ?? courseQuery.data ?? undefined;
  const playerCourses = course && !courses.some((item) => item.id === course.id) ? [...courses, course] : courses;
  const courseIndex = playerCourses.findIndex((item) => item.id === courseId);
  const isLoading = loading || (Boolean(courseId && !cachedCourse) && courseQuery.isPending);
  const playerError = error ?? (courseQuery.error ? 'Impossible de charger ce cours.' : null);
  const retry = () => {
    onRetry();
    void courseQuery.refetch();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onBackToCourses} className="rounded-full">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Tous les cours</span>
            <span className="sm:hidden">Retour</span>
          </Button>
          <Button type="button" size="sm" onClick={onLogin} className="hidden rounded-full sm:inline-flex">
            Se connecter
          </Button>
        </div>
      </header>
      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <CoursePlaylist
          courseId={courseId} courses={playerCourses} loading={isLoading} error={playerError}
          courseIndex={courseIndex} onOpenCourse={onOpenCourse} onRetry={retry}
        />
        <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">
            {isLoading && !course ? (
              <LoadingState label="Chargement du cours..." />
            ) : playerError && !course ? (
              <ErrorState message={playerError} onRetry={retry} />
            ) : !course ? (
              <EmptyState
                title="Cours privé ou introuvable"
                message="Ce cours est réservé aux membres connectés de la classe ou n’est pas publié en accès public."
                action={(
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button type="button" onClick={onLogin}>
                      Se connecter
                    </Button>
                    <Button type="button" variant="outline" onClick={onBackToCourses}>
                      Cours publics
                    </Button>
                  </div>
                )}
              />
            ) : (
              <CourseLessonContent
                course={course} courseIndex={courseIndex} courses={playerCourses}
                onOpenCourse={onOpenCourse} notes={notesByCourse[course.id] ?? ''}
                onNotesChange={(value) => setNotesByCourse((previous) => ({ ...previous, [course.id]: value }))}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

