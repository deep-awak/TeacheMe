import { useDeferredValue, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Course, SchoolClass } from '@teachme/shared';
import type { HttpClient } from '@/lib/httpClient';
import { CourseCatalogHeader } from '@/features/courses/CourseCatalogHeader';
import { CourseCatalogResults } from '@/features/courses/CourseCatalogResults';

type Props = {
  http: HttpClient;
  courses: Course[];
  classes: SchoolClass[];
  onOpenCourse: (courseId: string) => void;
  onBackHome: () => void;
  onLogin: () => void;
};

export function CourseCatalogPage(props: Props) {
  const { http, courses: cachedCourses, classes, onOpenCourse, onBackHome, onLogin } = props;
  const [query, setQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const deferredQuery = useDeferredValue(query.trim());
  const coursesQuery = useInfiniteQuery({
    queryKey: ['public', 'course-catalog', deferredQuery, selectedClassId, selectedSubject],
    queryFn: ({ pageParam }) => http.listPublicCourses({
      ...(deferredQuery ? { search: deferredQuery } : {}),
      ...(selectedClassId ? { classeId: selectedClassId } : {}),
      ...(selectedSubject ? { matiere: selectedSubject } : {}),
      cursor: pageParam,
      limit: 12,
    }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.courses.hasMore ? lastPage.courses.nextCursor ?? undefined : undefined,
  });
  const visibleCourses = coursesQuery.data?.pages.flatMap((page) => page.courses.items) ?? [];
  const totalCount = coursesQuery.data?.pages[0]?.courses.totalCount ?? 0;
  const subjects = coursesQuery.data?.pages[0]?.courses.subjects
    ?? Array.from(new Set(cachedCourses.map((course) => course.matiere))).sort((a, b) => a.localeCompare(b, 'fr'));
  const loading = coursesQuery.isPending;
  const error = coursesQuery.error ? 'Impossible de charger le catalogue des cours.' : null;
  const hasFilters = Boolean(selectedClassId || selectedSubject || query.trim());

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      <CourseCatalogHeader courseCount={totalCount} onBackHome={onBackHome} onLogin={onLogin} />
      <main className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl border border-[#E7E3DD] bg-white p-4 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] sm:p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#1E2430]"><SlidersHorizontal className="h-4 w-4 text-[#C43914]" />Rechercher et filtrer</div>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_1fr_1fr]">
              <label className="relative block"><span className="sr-only">Rechercher un cours</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Titre, matière, mot-clé..." className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] py-3 pl-10 pr-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10" /></label>
              <label><span className="sr-only">Filtrer par classe</span><select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"><option value="">Toutes les classes</option>{classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} · {schoolClass.niveau}</option>)}</select></label>
              <label><span className="sr-only">Filtrer par matière</span><select value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"><option value="">Toutes les matières</option>{subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#1E2430]">{hasFilters ? `${totalCount} résultat${totalCount > 1 ? 's' : ''}` : 'Cours accessibles sans compte'}</h2>
            {hasFilters && <button type="button" onClick={() => { setQuery(''); setSelectedClassId(''); setSelectedSubject(''); }} className="text-sm font-semibold text-[#A82E0E] underline underline-offset-4 hover:text-[#7E220B]">Effacer les filtres</button>}
          </div>
          <CourseCatalogResults
            courses={visibleCourses}
            loading={loading}
            error={error}
            onRetry={() => void coursesQuery.refetch()}
            onOpenCourse={onOpenCourse}
            hasMore={Boolean(coursesQuery.hasNextPage)}
            loadingMore={coursesQuery.isFetchingNextPage}
            onLoadMore={() => void coursesQuery.fetchNextPage()}
          />
        </div>
      </main>
    </div>
  );
}
