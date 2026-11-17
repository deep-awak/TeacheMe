import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FileText,
  NotebookPen,
  Play,
  RefreshCw,
} from 'lucide-react';
import { BrandMark } from '../../components/ui/BrandMark';
import type { Course } from '../../shared/schemas';

type PlayerTab = 'overview' | 'notes' | 'resources';

type CoursePlayerPageProps = {
  courseId: string | null;
  courses: Course[];
  loading: boolean;
  error: string | null;
  onOpenCourse: (courseId: string) => void;
  onBackToCourses: () => void;
  onRetry: () => void;
  onLogin: () => void;
};

const isValidVideoId = (value: string | undefined): value is string =>
  Boolean(value && /^[A-Za-z0-9_-]{11}$/.test(value));

export function CoursePlayerPage({
  courseId,
  courses,
  loading,
  error,
  onOpenCourse,
  onBackToCourses,
  onRetry,
  onLogin,
}: CoursePlayerPageProps) {
  const [activeTab, setActiveTab] = useState<PlayerTab>('overview');
  const [videoStarted, setVideoStarted] = useState(false);
  const [notesByCourse, setNotesByCourse] = useState<Record<string, string>>({});
  const course = courses.find((item) => item.id === courseId);
  const courseIndex = courses.findIndex((item) => item.id === courseId);
  const videoId = isValidVideoId(course?.videoId) ? course.videoId : null;

  useEffect(() => {
    setActiveTab('overview');
    setVideoStarted(false);
  }, [courseId]);

  const tabItems: Array<{ id: PlayerTab; label: string; icon: typeof BookOpen }> = [
    { id: 'overview', label: 'Aperçu', icon: FileText },
    { id: 'notes', label: 'Mes notes', icon: NotebookPen },
    { id: 'resources', label: 'Ressources', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#E7E3DD] bg-white px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onBackToCourses}
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DD] px-3 py-2 text-xs font-semibold text-[#525C6E] transition hover:border-[#C43914] hover:text-[#A82E0E] sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Tous les cours</span>
            <span className="sm:hidden">Retour</span>
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="hidden rounded-full bg-[#C43914] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#A82E0E] sm:inline-flex"
          >
            Se connecter
          </button>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="flex max-h-[45vh] flex-col overflow-hidden bg-[#1E2430] text-white lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:max-h-none">
          <div className="border-b border-white/10 px-5 py-5 sm:px-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">TeachMe Learning</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">Contenu des cours</h2>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/75">
                {courses.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-white/60">Choisissez une leçon pour continuer.</p>
          </div>

          <nav aria-label="Leçons disponibles" className="flex-1 space-y-1 overflow-y-auto p-3 sm:p-4">
            {loading ? (
              <p className="px-3 py-4 text-sm text-white/65">Chargement des cours...</p>
            ) : error ? (
              <div role="alert" className="rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white/80">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 inline-flex items-center gap-2 font-semibold text-white underline underline-offset-4"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Réessayer
                </button>
              </div>
            ) : courses.length === 0 ? (
              <p className="px-3 py-4 text-sm text-white/65">Aucun cours public n’est disponible.</p>
            ) : (
              courses.map((item, index) => {
                const isActive = item.id === courseId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onOpenCourse(item.id)}
                    className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition duration-200 ${
                      isActive
                        ? 'border-white/15 bg-white/10 shadow-sm'
                        : 'border-transparent hover:bg-white/5'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isActive ? 'bg-[#C43914] text-white' : 'bg-white/10 text-white/70'
                    }`}>
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm font-semibold leading-snug ${isActive ? 'text-white' : 'text-white/85'}`}>
                        {item.titre}
                      </span>
                      <span className="mt-1 block text-xs text-white/55">{item.classeNom} · {item.matiere}</span>
                    </span>
                    {isActive && <Play className="mt-1 h-4 w-4 shrink-0 fill-current text-[#F3CFC4]" />}
                  </button>
                );
              })
            )}
          </nav>

          {courses.length > 0 && (
            <div className="border-t border-white/10 px-5 py-4 text-xs text-white/55 sm:px-6">
              {courseIndex >= 0 ? `Cours ${courseIndex + 1} sur ${courses.length}` : `${courses.length} cours disponibles`}
            </div>
          )}
        </aside>

        <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">
            {loading && !course ? (
              <div className="rounded-2xl border border-[#E7E3DD] bg-white p-8 text-sm text-[#525C6E]">
                Chargement du cours...
              </div>
            ) : error && !course ? (
              <div role="alert" className="rounded-2xl border border-[#FECACA] bg-white p-8 text-sm text-[#991B1B]">
                <p>{error}</p>
                <button type="button" onClick={onRetry} className="mt-4 inline-flex items-center gap-2 font-semibold underline">
                  <RefreshCw className="h-4 w-4" />
                  Réessayer
                </button>
              </div>
            ) : !course ? (
              <div className="rounded-2xl border border-[#E7E3DD] bg-white p-8">
                <BookOpen className="h-8 w-8 text-[#C43914]" />
                <h1 className="mt-4 font-display text-2xl font-bold">Ce cours est introuvable</h1>
                <p className="mt-2 text-sm text-[#525C6E]">Il n’est peut-être plus publié ou le lien est incorrect.</p>
                <button type="button" onClick={onBackToCourses} className="mt-5 font-semibold text-[#A82E0E] hover:underline">
                  Retourner aux cours
                </button>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A82E0E]">
                    {course.matiere} <span className="px-1 text-[#F3CFC4]">/</span> {course.classeNom}
                  </p>
                  <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">
                    {course.titre}
                  </h1>
                  <p className="mt-2 text-sm text-[#788296]">
                    Cours en accès libre <span className="px-1.5">·</span> Proposé par {course.videoCredit ?? course.auteurNom}
                  </p>
                </div>

                <div className="mt-6 overflow-hidden rounded-2xl bg-[#111318] shadow-[0_24px_60px_-32px_rgba(30,36,48,0.6)]">
                  {videoId && videoStarted ? (
                    <iframe
                      title={`Cours vidéo : ${course.titre}`}
                      src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
                      loading="eager"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="aspect-video w-full"
                    />
                  ) : videoId ? (
                    <button
                      type="button"
                      aria-label={`Lancer la vidéo du cours : ${course.titre}`}
                      onClick={() => setVideoStarted(true)}
                      className="group relative block aspect-video w-full overflow-hidden bg-[#1E2430] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
                        alt=""
                        aria-hidden="true"
                        fetchPriority="high"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/75 via-[#1E2430]/10 to-[#1E2430]/15" />
                      <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C43914] text-white shadow-xl transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        </span>
                        <span className="text-sm font-semibold">Lancer la vidéo</span>
                      </span>
                    </button>
                  ) : (
                    <div className="flex aspect-video flex-col items-center justify-center px-6 text-center text-white">
                      <Play className="h-12 w-12 text-[#F3CFC4]" />
                      <p className="mt-4 font-semibold">La vidéo de ce cours sera bientôt disponible.</p>
                    </div>
                  )}
                </div>

                <div className="mt-7 border-b border-[#E7E3DD]">
                  <nav aria-label="Informations du cours" className="flex gap-6 overflow-x-auto">
                    {tabItems.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={activeTab === id}
                        onClick={() => setActiveTab(id)}
                        className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
                          activeTab === id
                            ? 'border-[#C43914] text-[#A82E0E]'
                            : 'border-transparent text-[#788296] hover:text-[#1E2430]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </button>
                    ))}
                  </nav>
                </div>

                <section className="min-h-48 py-6" aria-live="polite">
                  {activeTab === 'overview' ? (
                    <div className="max-w-3xl">
                      <h2 className="font-display text-lg font-semibold">À propos de ce cours</h2>
                      <p className="mt-3 text-sm leading-7 text-[#525C6E]">{course.description}</p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#FDF2EE] px-3 py-1.5 text-xs font-semibold text-[#A82E0E]">{course.classeNom}</span>
                        <span className="rounded-full bg-[#F3F1ED] px-3 py-1.5 text-xs font-semibold text-[#525C6E]">{course.matiere}</span>
                      </div>
                    </div>
                  ) : activeTab === 'notes' ? (
                    <div className="max-w-3xl">
                      <label htmlFor="course-notes" className="font-display text-lg font-semibold">Mes notes personnelles</label>
                      <p className="mt-2 text-sm text-[#788296]">Notez ici les idées importantes pendant votre cours.</p>
                      <textarea
                        id="course-notes"
                        rows={6}
                        value={notesByCourse[course.id] ?? ''}
                        onChange={(event) => setNotesByCourse((previous) => ({
                          ...previous,
                          [course.id]: event.target.value,
                        }))}
                        placeholder="Écrivez vos notes..."
                        className="mt-4 w-full resize-y rounded-xl border border-[#E7E3DD] bg-white p-4 text-sm leading-relaxed text-[#1E2430] outline-none transition focus:border-[#C43914] focus:ring-2 focus:ring-[#C43914]/10"
                      />
                    </div>
                  ) : (
                    <div className="max-w-3xl">
                      <h2 className="font-display text-lg font-semibold">Ressources du cours</h2>
                      <p className="mt-2 text-sm text-[#525C6E]">
                        {course.videoCredit ? `Vidéo proposée par ${course.videoCredit}.` : 'Ressource vidéo du cours.'}
                      </p>
                      {videoId && (
                        <a
                          href={`https://www.youtube.com/watch?v=${videoId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E7E3DD] bg-white px-4 py-3 text-sm font-semibold text-[#A82E0E] transition hover:border-[#F3CFC4] hover:bg-[#FDF2EE]"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Ouvrir la vidéo sur YouTube
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  )}
                </section>

                {courseIndex >= 0 && courseIndex < courses.length - 1 && (
                  <div className="flex justify-end border-t border-[#E7E3DD] py-5">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(courses[courseIndex + 1].id)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E]"
                    >
                      Cours suivant
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
