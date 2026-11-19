import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { BookOpen, CalendarDays, ClipboardCheck, ExternalLink, LoaderCircle, RefreshCw, Trophy } from 'lucide-react';
import { currentSchoolYear, curriculumReferencesForClass, type CourseResourceType } from '@teachme/shared';
import { useApp } from '@/context/AppContext';
import { CourseAssets } from '@/features/courses/CourseAssets';
import { ClassAssessmentsPanel } from '@/features/community/ClassAssessmentsPanel';
import { queryKeys } from '@/lib/queryKeys';

const resourceTypes: Array<{ value: CourseResourceType | 'TOUT'; label: string }> = [
  { value: 'TOUT', label: 'Tout le programme' },
  { value: 'LECON', label: 'Leçons' },
  { value: 'EXERCICE', label: 'Exercices' },
  { value: 'EXAMEN', label: 'Examens' },
  { value: 'CONCOURS', label: 'Concours' },
];

const typeLabels: Record<CourseResourceType, string> = {
  LECON: 'Leçon',
  EXERCICE: 'Exercice',
  EXAMEN: 'Examen',
  CONCOURS: 'Concours',
};

const typeIcons = {
  LECON: BookOpen,
  EXERCICE: ClipboardCheck,
  EXAMEN: CalendarDays,
  CONCOURS: Trophy,
} satisfies Record<CourseResourceType, typeof BookOpen>;

export function ClassProgramView() {
  const { http, user } = useApp();
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear());
  const [resourceType, setResourceType] = useState<CourseResourceType | 'TOUT'>('TOUT');

  const coursesQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(
      user?.id ?? '',
      'courses',
      user?.classeId ?? '',
      schoolYear,
      resourceType,
    ),
    queryFn: async ({ pageParam }) => http.listCourses({
      ...(user?.classeId ? { classeId: user.classeId } : {}),
      anneeScolaire: schoolYear,
      ...(resourceType !== 'TOUT' ? { typeRessource: resourceType } : {}),
      cursor: pageParam,
      limit: 20,
    }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.courses.hasMore ? lastPage.courses.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id && user.classeId),
    meta: { persist: true },
  });
  const courses = coursesQuery.data?.pages.flatMap((page) => page.courses.items) ?? [];
  const loading = coursesQuery.isPending;
  const error = coursesQuery.error ? 'Impossible de charger le programme scolaire.' : null;

  const years = useMemo(() => coursesQuery.data?.pages[0]?.courses.schoolYears ?? [], [coursesQuery.data]);
  useEffect(() => {
    if (years.length && !years.includes(schoolYear)) setSchoolYear(years[0] ?? currentSchoolYear());
  }, [schoolYear, years]);

  const visibleCourses = courses;
  const curriculumReferences = curriculumReferencesForClass(user?.classeNom);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C43914]">Programme de {user?.classeNom ?? 'ma classe'}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#1E2430]">Programme scolaire</h3>
            <p className="mt-1 text-sm text-[#525C6E]">Les leçons et ressources de l’année, partagées avec tous les groupes de la classe.</p>
          </div>
          <label className="text-xs font-semibold text-[#525C6E]">Année scolaire
            <select value={schoolYear} onChange={(event) => setSchoolYear(event.target.value)} className="mt-1 block rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm text-[#1E2430]">
              {years.length === 0 && <option value={schoolYear}>{schoolYear}</option>}
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
        </div>
      </header>

      {curriculumReferences.length > 0 && (
        <aside className="rounded-2xl border border-[#F3CFC4] bg-[#FDF2EE] p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">Comparaison internationale · France</p>
          <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">
            Ces liens renvoient aux programmes publiés par Éduscol. Ils servent de comparaison et ne remplacent pas le programme officiel de Madagascar.
          </p>
          <ul className="mt-3 space-y-2">
            {curriculumReferences.map((reference) => (
              <li key={reference.url}>
                <a href={reference.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] underline">
                  {reference.title} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <span className="ml-2 text-xs text-[#788296]">{reference.gradeBand}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <ClassAssessmentsPanel />

      <nav className="flex flex-wrap gap-2" aria-label="Filtrer le programme par type">
        {resourceTypes.map((item) => (
          <button key={item.value} type="button" aria-pressed={resourceType === item.value} onClick={() => setResourceType(item.value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${resourceType === item.value ? 'bg-[#C43914] text-white' : 'border border-[#E7E3DD] bg-white text-[#525C6E] hover:border-[#C43914]'}`}>
            {item.label}
          </button>
        ))}
      </nav>

      {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]"><span>{error}</span><button type="button" onClick={() => void coursesQuery.refetch()} className="inline-flex shrink-0 items-center gap-2 font-semibold"><RefreshCw className="h-4 w-4" />Réessayer</button></div>}
      {loading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-[#525C6E]"><LoaderCircle className="h-5 w-5 animate-spin text-[#C43914]" />Chargement du programme…</div>
      ) : visibleCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9D4CC] bg-white px-6 py-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#C43914]" />
          <h4 className="mt-3 font-display font-semibold text-[#1E2430]">Aucune ressource pour {schoolYear}</h4>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#525C6E]">Les leçons, exercices et examens publiés par l’équipe pédagogique apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleCourses.map((course) => {
            const type = course.typeRessource ?? 'LECON';
            const Icon = typeIcons[type];
            return (
              <article key={course.id} className="rounded-2xl border border-[#E7E3DD] bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2EE] text-[#C43914]"><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#A82E0E]">
                      <span>{typeLabels[type]}</span><span>·</span><span>{course.matiere}</span>
                    </div>
                    <h4 className="mt-1 font-display text-lg font-semibold text-[#1E2430]">{course.titre}</h4>
                    {course.chapitre && <p className="mt-1 text-xs font-medium text-[#788296]">{course.chapitre}</p>}
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#525C6E]">{course.description}</p>
                {course.videoId && <a className="mt-3 inline-block text-sm font-semibold text-[#A82E0E] underline" href={`https://www.youtube.com/watch?v=${course.videoId}`} target="_blank" rel="noreferrer">Voir la vidéo du cours</a>}
                <CourseAssets assets={course.assets ?? []} />
              </article>
            );
          })}
        </div>
      )}
      {coursesQuery.hasNextPage && (
        <div className="text-center">
          <button type="button" disabled={coursesQuery.isFetchingNextPage} onClick={() => void coursesQuery.fetchNextPage()} className="rounded-full border border-[#E7E3DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E] disabled:opacity-60">
            {coursesQuery.isFetchingNextPage ? 'Chargement…' : 'Charger plus de ressources'}
          </button>
        </div>
      )}
    </section>
  );
}
