import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  FlaskConical,
  GraduationCap,
  PieChart,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandMark } from '../../components/ui/BrandMark';
import type { Course, SchoolClass } from '../../shared/schemas';

type CourseCatalogPageProps = {
  courses: Course[];
  classes: SchoolClass[];
  loading: boolean;
  error: string | null;
  onOpenCourse: (courseId: string) => void;
  onBackHome: () => void;
  onLogin: () => void;
  onRetry: () => void;
};

const isValidVideoId = (value: string | undefined): value is string =>
  Boolean(value && /^[A-Za-z0-9_-]{11}$/.test(value));

export function CourseCatalogPage({
  courses,
  classes,
  loading,
  error,
  onOpenCourse,
  onBackHome,
  onLogin,
  onRetry,
}: CourseCatalogPageProps) {
  const [query, setQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');

  const subjects = Array.from(new Set(courses.map((course) => course.matiere))).sort((a, b) =>
    a.localeCompare(b, 'fr'),
  );
  const normalizedQuery = query.trim().toLocaleLowerCase('fr');
  const visibleCourses = courses.filter((course) => {
    const matchesQuery =
      !normalizedQuery ||
      [course.titre, course.description, course.matiere, course.classeNom ?? '']
        .some((value) => value.toLocaleLowerCase('fr').includes(normalizedQuery));
    const matchesClass = !selectedClassId || course.classeId === selectedClassId;
    const matchesSubject = !selectedSubject || course.matiere === selectedSubject;
    return matchesQuery && matchesClass && matchesSubject;
  });

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#E7E3DD] bg-white px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E3DD] px-3 py-2 text-xs font-semibold text-[#525C6E] transition hover:border-[#C43914] hover:text-[#A82E0E] sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Accueil</span>
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="rounded-full bg-[#C43914] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#A82E0E] sm:text-sm"
          >
            Se connecter
          </button>
        </div>
      </header>

      <main>
        <section className="relative isolate flex min-h-[300px] items-center overflow-hidden bg-[#C43914] px-5 py-12 text-white sm:px-8 sm:py-16 lg:min-h-[340px] lg:px-10">
          <img
            src="/images/online-collaboration.webp"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#621A0E]/90 via-[#C43914]/75 to-[#1E2430]/35"
          />
          <div className="relative mx-auto w-full max-w-7xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Bibliothèque TeachMe</p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Tous les cours
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              Explorez les cours publics par classe ou matière, puis ouvrez une leçon pour apprendre à votre rythme.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white">
              <BookOpen className="h-4 w-4" />
              {courses.length} {courses.length > 1 ? 'cours disponibles' : 'cours disponible'}
            </p>
          </div>
        </section>

        <section className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-2xl border border-[#E7E3DD] bg-white p-4 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] sm:p-5">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#1E2430]">
                <SlidersHorizontal className="h-4 w-4 text-[#C43914]" />
                Rechercher et filtrer
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_1fr_1fr]">
                <label className="relative block">
                  <span className="sr-only">Rechercher un cours</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Titre, matière, mot-clé..."
                    className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] py-3 pl-10 pr-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"
                  />
                </label>
                <label>
                  <span className="sr-only">Filtrer par classe</span>
                  <select
                    value={selectedClassId}
                    onChange={(event) => setSelectedClassId(event.target.value)}
                    className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"
                  >
                    <option value="">Toutes les classes</option>
                    {classes.map((schoolClass) => (
                      <option key={schoolClass.id} value={schoolClass.id}>
                        {schoolClass.nom} · {schoolClass.niveau}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Filtrer par matière</span>
                  <select
                    value={selectedSubject}
                    onChange={(event) => setSelectedSubject(event.target.value)}
                    className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"
                  >
                    <option value="">Toutes les matières</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[#1E2430]">
                {selectedClassId || selectedSubject || normalizedQuery
                  ? `${visibleCourses.length} résultat${visibleCourses.length > 1 ? 's' : ''}`
                  : 'Cours accessibles sans compte'}
              </h2>
              {(selectedClassId || selectedSubject || normalizedQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedClassId('');
                    setSelectedSubject('');
                  }}
                  className="text-sm font-semibold text-[#A82E0E] underline underline-offset-4 hover:text-[#7E220B]"
                >
                  Effacer les filtres
                </button>
              )}
            </div>

            {loading ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="h-80 animate-pulse rounded-3xl border border-[#E7E3DD] bg-white" />
                ))}
              </div>
            ) : error ? (
              <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#FECACA] bg-white p-6 text-center text-sm text-[#991B1B]">
                <p>{error}</p>
                <button type="button" onClick={onRetry} className="mt-3 font-semibold underline">Réessayer</button>
              </div>
            ) : visibleCourses.length === 0 ? (
              <div className="mt-5 rounded-3xl border border-[#E7E3DD] bg-white px-6 py-14 text-center">
                <BookOpen className="mx-auto h-9 w-9 text-[#C43914]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1E2430]">Aucun cours trouvé</h3>
                <p className="mt-2 text-sm text-[#525C6E]">Essayez une autre recherche ou effacez les filtres.</p>
              </div>
            ) : (
              <div className="mt-5 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCourses.map((course, index) => {
                  const videoId = isValidVideoId(course.videoId) ? course.videoId : null;
                  const CourseIcon = course.illustration === 'fractions'
                    ? PieChart
                    : course.illustration === 'equations'
                      ? Calculator
                    : course.illustration === 'mouvement'
                      ? FlaskConical
                      : GraduationCap;
                  return (
                    <motion.article
                      key={course.id}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.04 }}
                      className="overflow-hidden rounded-3xl border border-[#E7E3DD] bg-white shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-shadow hover:shadow-[0_24px_55px_-34px_rgba(30,36,48,0.42)]"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id)}
                        aria-label={`Ouvrir le cours : ${course.titre}`}
                        className="group relative block aspect-video w-full overflow-hidden bg-[#FDF2EE] text-[#C43914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                      >
                        <CourseIcon className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
                        {videoId && (
                          <img
                            src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.hidden = true;
                            }}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/65 via-transparent to-[#1E2430]/10" />
                        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                          {course.classeNom} · {course.matiere}
                        </span>
                        {videoId && (
                          <span className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#C43914] text-white shadow-lg transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                            <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                      <div className="p-5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">
                          {course.matiere} · {course.classeNom}
                        </p>
                        <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E2430]">
                          {course.titre}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">{course.description}</p>
                        {course.videoCredit && (
                          <p className="mt-3 text-xs text-[#788296]">Vidéo proposée par {course.videoCredit}</p>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id)}
                          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                        >
                          Voir le cours
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
