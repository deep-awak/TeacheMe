import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarDays, ClipboardCheck, Download, ExternalLink, Trophy } from 'lucide-react';
import { currentSchoolYear, curriculumReferencesForClass, type CourseResourceType } from '@/shared';
import { useApp } from '@/context/AppContext';
import { CourseAssets } from '@/features/courses/CourseAssets';
import { ClassAssessmentsPanel } from '@/features/community/ClassAssessmentsPanel';
import { OfficialLearningView } from '@/features/community/OfficialLearningView';
import { queryKeys } from '@/lib/queryKeys';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  LoadMoreButton,
  NativeSelect,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui';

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
    queryFn: async ({ pageParam }) =>
      http.listCourses({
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

  const curriculumReferences = curriculumReferencesForClass(user?.classeNom);
  const needsTerminaleSeries = user?.classeNom?.trim().toLocaleLowerCase('fr') === 'terminale';
  const publishedProgramQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'published-official-program', user?.classeId ?? ''),
    queryFn: () => http.getPublishedOfficialProgram(user?.classeId ?? ''),
    enabled: Boolean(user?.id && user.classeId),
  });
  const publishedProgram = publishedProgramQuery.data?.program ?? null;

  return (
    <section className="space-y-5">
      <Card>
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Programme de {user?.classeNom ?? 'ma classe'}
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold">Programme scolaire</CardTitle>
              <p className="mt-1 text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
                Les leçons et ressources de l’année, partagées avec tous les groupes de la classe.
              </p>
            </div>
            <FormField label="Année scolaire" htmlFor="program-school-year" className="w-40">
              <NativeSelect
                id="program-school-year"
                value={schoolYear}
                onChange={(event) => setSchoolYear(event.target.value)}
              >
                {years.length === 0 && <option value={schoolYear}>{schoolYear}</option>}
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
        </CardHeader>
      </Card>

      {publishedProgram?.plan && (
        <OfficialLearningView program={publishedProgram} />
      )}

      {publishedProgramQuery.isError && (
        <ErrorState
          message="Impossible de charger le programme officiel de votre classe."
          onRetry={() => void publishedProgramQuery.refetch()}
        />
      )}

      {publishedProgram?.storagePath && !publishedProgram?.plan && (
        <Card className="border-primary/20">
          <CardHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Programme officiel · Madagascar</p>
            <CardTitle className="mt-1 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold">{publishedProgram.plan?.title ?? publishedProgram.classeNom}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <a
              href={http.getOfficialProgramDownloadUrl(publishedProgram.id)}
              className="inline-flex items-center gap-2 font-semibold text-primary"
              download
            >
              <Download className="h-4 w-4" /> Télécharger le PDF officiel
            </a>
            {publishedProgram.plan && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[clamp(1rem,2.5vw,2rem)]">
                {publishedProgram.plan.sections.map((section) => (
                  <div key={section.id} className="rounded-lg border border-border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">{section.matiere}</p>
                    <h4 className="mt-1 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold">{section.chapitre}</h4>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                      {section.objectifs.slice(0, 3).map((objectif) => <li key={objectif}>{objectif}</li>)}
                    </ul>
                    {section.quiz.map((quiz) => (
                      <div key={quiz.question} className="mt-3 rounded-md bg-accent/60 p-3 text-sm">
                        <p className="font-semibold">Quiz : {quiz.question}</p>
                        <p className="mt-1 text-muted-foreground">Réponse: {quiz.options[quiz.correctIndex]}</p>
                      </div>
                    ))}
                    <a href={section.youtubeSearchUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      <ExternalLink className="h-3.5 w-3.5" /> Vidéos YouTube
                    </a>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {curriculumReferences.length > 0 && (
        <Card className="border-primary/20 bg-accent/60">
          <CardContent className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
              Comparaison internationale · France
            </p>
            <p className="text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
              Ces liens renvoient aux programmes publiés par Éduscol. Ils servent de comparaison et ne remplacent pas le programme officiel de Madagascar.
            </p>
            <ul className="space-y-2">
              {curriculumReferences.map((reference) => (
                <li key={reference.url}>
                  <a
                    href={reference.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-accent-foreground underline"
                  >
                    {reference.title} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <span className="ml-2 text-xs text-muted-foreground">{reference.gradeBand}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <ClassAssessmentsPanel />

      <Tabs
        value={resourceType}
        onValueChange={(next) => setResourceType(next as CourseResourceType | 'TOUT')}
      >
        <TabsList className="h-auto flex-wrap p-1" aria-label="Filtrer le programme par type">
          {resourceTypes.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="px-3.5 py-1.5">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {error ? (
        <ErrorState message={error} onRetry={() => void coursesQuery.refetch()} />
      ) : loading ? (
        <LoadingState label="Chargement du programme…" compact />
      ) : courses.length === 0 ? (
        <EmptyState
          title={needsTerminaleSeries ? 'Choisissez votre série de Terminale' : `Aucune ressource pour ${schoolYear}`}
          message={needsTerminaleSeries
            ? 'Les programmes sont séparés par série. L’administrateur doit choisir votre classe exacte dans Comptes & Classes : Terminale A, C, D, L, OSE ou S.'
            : 'Les leçons, exercices et examens publiés par l’équipe pédagogique apparaîtront ici.'}
        />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[clamp(1rem,2.5vw,2rem)]">
          {courses.map((course) => {
            const type = course.typeRessource ?? 'LECON';
            const Icon = typeIcons[type];
            return (
              <Card key={course.id}>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground">
                        <span>{typeLabels[type]}</span>
                        <span>·</span>
                        <span>{course.matiere}</span>
                      </div>
                      <h4 className="mt-1 font-display text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">
                        {course.titre}
                      </h4>
                      {course.chapitre && (
                        <p className="mt-1 text-xs font-medium text-muted-foreground">{course.chapitre}</p>
                      )}
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
                    {course.description}
                  </p>
                  {(course.videoId || course.youtubeSearchUrl) && (
                    <a
                      className="inline-block text-sm font-semibold text-accent-foreground underline"
                      href={course.videoId ? `https://www.youtube.com/watch?v=${course.videoId}` : course.youtubeSearchUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Voir les vidéos YouTube du cours
                    </a>
                  )}
                  {course.quiz?.map((quiz) => (
                    <div key={quiz.question} className="rounded-lg border border-border bg-accent/40 p-3 text-sm">
                      <p className="font-semibold">Quiz : {quiz.question}</p>
                      <p className="mt-1 text-muted-foreground">Réponse : {quiz.options[quiz.correctIndex]}</p>
                    </div>
                  ))}
                  <CourseAssets assets={course.assets ?? []} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <LoadMoreButton
        hasNextPage={coursesQuery.hasNextPage}
        isFetching={coursesQuery.isFetchingNextPage}
        onLoadMore={() => void coursesQuery.fetchNextPage()}
        label="Charger plus de ressources"
      />
    </section>
  );
}
