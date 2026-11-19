import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronRight, ExternalLink, FileText, NotebookPen, Play } from 'lucide-react';
import type { Course } from '@teachme/shared';
import { CourseAssets } from '@/features/courses/CourseAssets';

type PlayerTab = 'overview' | 'notes' | 'resources';
const validVideoId = (value: string | undefined) => Boolean(value && /^[A-Za-z0-9_-]{11}$/.test(value));

export function CourseLessonContent({
  course, courseIndex, courses, onOpenCourse,
  notes, onNotesChange,
}: {
  course: Course;
  courseIndex: number;
  courses: Course[];
  onOpenCourse: (id: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<PlayerTab>('overview');
  const [videoStarted, setVideoStarted] = useState(false);
  useEffect(() => {
    setActiveTab('overview');
    setVideoStarted(false);
  }, [course.id]);
  const videoId = validVideoId(course.videoId) ? course.videoId : null;
  const tabs: Array<{ id: PlayerTab; label: string; icon: typeof BookOpen }> = [
    { id: 'overview', label: 'Aperçu', icon: FileText },
    { id: 'notes', label: 'Mes notes', icon: NotebookPen },
    { id: 'resources', label: 'Ressources', icon: BookOpen },
  ];
  return (
    <>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A82E0E]">{course.matiere} <span className="px-1 text-[#F3CFC4]">/</span> {course.classeNom}</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">{course.titre}</h1>
        <p className="mt-2 text-sm text-[#788296]">Cours en accès libre <span className="px-1.5">·</span> Proposé par {course.videoCredit ?? course.auteurNom}</p>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl bg-[#111318] shadow-[0_24px_60px_-32px_rgba(30,36,48,0.6)]">
        {videoId && videoStarted ? (
          <iframe title={`Cours vidéo : ${course.titre}`} src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`} loading="eager" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen className="aspect-video w-full" />
        ) : videoId ? (
          <button type="button" aria-label={`Lancer la vidéo du cours : ${course.titre}`} onClick={() => setVideoStarted(true)} className="group relative block aspect-video w-full overflow-hidden bg-[#1E2430] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]">
            <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" aria-hidden="true" fetchPriority="high" onError={(event) => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
            <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/75 via-[#1E2430]/10 to-[#1E2430]/15" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C43914] text-white shadow-xl transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]"><Play className="ml-1 h-7 w-7 fill-current" /></span><span className="text-sm font-semibold">Lancer la vidéo</span></span>
          </button>
        ) : <div className="flex aspect-video flex-col items-center justify-center px-6 text-center text-white"><Play className="h-12 w-12 text-[#F3CFC4]" /><p className="mt-4 font-semibold">La vidéo de ce cours sera bientôt disponible.</p></div>}
      </div>
      <div className="mt-7 border-b border-[#E7E3DD]">
        <nav aria-label="Informations du cours" className="flex gap-6 overflow-x-auto">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => setActiveTab(id)} className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${activeTab === id ? 'border-[#C43914] text-[#A82E0E]' : 'border-transparent text-[#788296] hover:text-[#1E2430]'}`}><Icon className="h-4 w-4" />{label}</button>
          ))}
        </nav>
      </div>
      <section className="min-h-48 py-6" aria-live="polite">
        {activeTab === 'overview' ? (
          <div className="max-w-3xl"><h2 className="font-display text-lg font-semibold">À propos de ce cours</h2><p className="mt-3 text-sm leading-7 text-[#525C6E]">{course.description}</p><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full bg-[#FDF2EE] px-3 py-1.5 text-xs font-semibold text-[#A82E0E]">{course.classeNom}</span><span className="rounded-full bg-[#F3F1ED] px-3 py-1.5 text-xs font-semibold text-[#525C6E]">{course.matiere}</span></div></div>
        ) : activeTab === 'notes' ? (
          <div className="max-w-3xl"><label htmlFor="course-notes" className="font-display text-lg font-semibold">Mes notes personnelles</label><p className="mt-2 text-sm text-[#788296]">Notez ici les idées importantes pendant votre cours.</p><textarea id="course-notes" rows={6} value={notes} onChange={(event) => onNotesChange(event.target.value)} placeholder="Écrivez vos notes..." className="mt-4 w-full resize-y rounded-xl border border-[#E7E3DD] bg-white p-4 text-sm leading-relaxed text-[#1E2430] outline-none transition focus:border-[#C43914] focus:ring-2 focus:ring-[#C43914]/10" /></div>
        ) : (
          <div className="max-w-3xl">
            <h2 className="font-display text-lg font-semibold">Ressources du cours</h2>
            <p className="mt-2 text-sm text-[#525C6E]">{course.videoCredit ? `Vidéo proposée par ${course.videoCredit}.` : 'Ressources pédagogiques publiées.'}</p>
            {videoId && <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E7E3DD] bg-white px-4 py-3 text-sm font-semibold text-[#A82E0E] transition hover:border-[#F3CFC4] hover:bg-[#FDF2EE]"><ExternalLink className="h-4 w-4" />Ouvrir la vidéo sur YouTube<ArrowUpRight className="h-4 w-4" /></a>}
            <CourseAssets assets={course.assets ?? []} />
          </div>
        )}
      </section>
      {courseIndex >= 0 && courseIndex < courses.length - 1 && (
        <div className="flex justify-end border-t border-[#E7E3DD] py-5"><button type="button" onClick={() => onOpenCourse(courses[courseIndex + 1].id)} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E]">Cours suivant<ChevronRight className="h-4 w-4" /></button></div>
      )}
    </>
  );
}
