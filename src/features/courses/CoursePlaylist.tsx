import { Play, RefreshCw } from 'lucide-react';
import type { Course } from '../../../../api_teachme/packages/shared/src';

export function CoursePlaylist({
  courseId, courses, loading, error, courseIndex, onOpenCourse, onRetry,
}: {
  courseId: string | null;
  courses: Course[];
  loading: boolean;
  error: string | null;
  courseIndex: number;
  onOpenCourse: (id: string) => void;
  onRetry: () => void;
}) {
  return (
    <aside className="flex max-h-[45vh] flex-col overflow-hidden bg-[#1E2430] text-white lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:max-h-none">
      <div className="border-b border-white/10 px-5 py-5 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">TeachMe Learning</p>
        <div className="mt-2 flex items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">Contenu des cours</h2><span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/75">{courses.length}</span></div>
        <p className="mt-1 text-xs text-white/60">Choisissez une leçon pour continuer.</p>
      </div>
      <nav aria-label="Leçons disponibles" className="flex-1 space-y-1 overflow-y-auto p-3 sm:p-4">
        {loading ? <p className="px-3 py-4 text-sm text-white/65">Chargement des cours...</p>
          : error ? <div role="alert" className="rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white/80"><p>{error}</p><button type="button" onClick={onRetry} className="mt-3 inline-flex items-center gap-2 font-semibold text-white underline underline-offset-4"><RefreshCw className="h-3.5 w-3.5" />Réessayer</button></div>
            : courses.length === 0 ? <p className="px-3 py-4 text-sm text-white/65">Aucun cours public n’est disponible.</p>
              : courses.map((course, index) => {
                const isActive = course.id === courseId;
                return (
                  <button key={course.id} type="button" aria-current={isActive ? 'page' : undefined} onClick={() => onOpenCourse(course.id)} className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition duration-200 ${isActive ? 'border-white/15 bg-white/10 shadow-sm' : 'border-transparent hover:bg-white/5'}`}>
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${isActive ? 'bg-[#C43914] text-white' : 'bg-white/10 text-white/70'}`}>{index + 1}</span>
                    <span className="min-w-0 flex-1"><span className={`block text-sm font-semibold leading-snug ${isActive ? 'text-white' : 'text-white/85'}`}>{course.titre}</span><span className="mt-1 block text-xs text-white/55">{course.classeNom} · {course.matiere}</span></span>
                    {isActive && <Play className="mt-1 h-4 w-4 shrink-0 fill-current text-[#F3CFC4]" />}
                  </button>
                );
              })}
      </nav>
      {courses.length > 0 && <div className="border-t border-white/10 px-5 py-4 text-xs text-white/55 sm:px-6">{courseIndex >= 0 ? `Cours ${courseIndex + 1} sur ${courses.length}` : `${courses.length} cours disponibles`}</div>}
    </aside>
  );
}
