import { useState } from 'react';
import { ArrowLeft, BookOpen, RefreshCw } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import type { Course } from '@teachme/shared';
import { CourseLessonContent } from '@/features/courses/CourseLessonContent';
import { CoursePlaylist } from '@/features/courses/CoursePlaylist';

type Props = {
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
  const { courseId, courses, loading, error, onOpenCourse, onBackToCourses, onRetry, onLogin } = props;
  const [notesByCourse, setNotesByCourse] = useState<Record<string, string>>({});
  const course = courses.find((item) => item.id === courseId);
  const courseIndex = courses.findIndex((item) => item.id === courseId);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#E7E3DD] bg-white px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <button type="button" onClick={onBackToCourses} className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DD] px-3 py-2 text-xs font-semibold text-[#525C6E] transition hover:border-[#C43914] hover:text-[#A82E0E] sm:px-4 sm:text-sm"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Tous les cours</span><span className="sm:hidden">Retour</span></button>
          <button type="button" onClick={onLogin} className="hidden rounded-full bg-[#C43914] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#A82E0E] sm:inline-flex">Se connecter</button>
        </div>
      </header>
      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <CoursePlaylist
          courseId={courseId} courses={courses} loading={loading} error={error}
          courseIndex={courseIndex} onOpenCourse={onOpenCourse} onRetry={onRetry}
        />
        <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">
            {loading && !course ? (
              <div className="rounded-2xl border border-[#E7E3DD] bg-white p-8 text-sm text-[#525C6E]">Chargement du cours...</div>
            ) : error && !course ? (
              <div role="alert" className="rounded-2xl border border-[#FECACA] bg-white p-8 text-sm text-[#991B1B]"><p>{error}</p><button type="button" onClick={onRetry} className="mt-4 inline-flex items-center gap-2 font-semibold underline"><RefreshCw className="h-4 w-4" />Réessayer</button></div>
            ) : !course ? (
              <div className="rounded-2xl border border-[#E7E3DD] bg-white p-8"><BookOpen className="h-8 w-8 text-[#C43914]" /><h1 className="mt-4 font-display text-2xl font-bold">Ce cours est introuvable</h1><p className="mt-2 text-sm text-[#525C6E]">Il n’est peut-être plus publié ou le lien est incorrect.</p><button type="button" onClick={onBackToCourses} className="mt-5 font-semibold text-[#A82E0E] hover:underline">Retourner aux cours</button></div>
            ) : (
              <CourseLessonContent
                course={course} courseIndex={courseIndex} courses={courses}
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
