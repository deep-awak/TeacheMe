import { useDeferredValue, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Course, SchoolClass } from '@/shared';
import type { HttpClient } from '@/lib/httpClient';
import { Button, Card, CardContent, Input, NativeSelect } from '@/components/ui';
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
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <CourseCatalogHeader courseCount={totalCount} onBackHome={onBackHome} onLogin={onLogin} />
      <main className="px-[clamp(1rem,4vw,3.5rem)] py-8 lg:py-10">
        <div className="mx-auto w-full max-w-7xl">
          <Card className="shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)]">
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Rechercher et filtrer
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_1fr_1fr]">
                <label className="relative block">
                  <span className="sr-only">Rechercher un cours</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Titre, matière, mot-clé..."
                    className="pl-10"
                  />
                </label>
                <label>
                  <span className="sr-only">Filtrer par classe</span>
                  <NativeSelect
                    value={selectedClassId}
                    onChange={(event) => setSelectedClassId(event.target.value)}
                  >
                    <option value="">Toutes les classes</option>
                    {classes.map((schoolClass) => (
                      <option key={schoolClass.id} value={schoolClass.id}>
                        {schoolClass.nom} · {schoolClass.niveau}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label>
                  <span className="sr-only">Filtrer par matière</span>
                  <NativeSelect
                    value={selectedSubject}
                    onChange={(event) => setSelectedSubject(event.target.value)}
                  >
                    <option value="">Toutes les matières</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </CardContent>
          </Card>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold text-foreground">
              {hasFilters ? `${totalCount} résultat${totalCount > 1 ? 's' : ''}` : 'Cours publics en accès libre'}
            </h2>
            {hasFilters && (
              <Button
                type="button"
                variant="link"
                onClick={() => { setQuery(''); setSelectedClassId(''); setSelectedSubject(''); }}
                className="px-0 text-[#0369A1]"
              >
                Effacer les filtres
              </Button>
            )}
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

