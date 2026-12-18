import React, { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Eye,
  FlaskConical,
  Globe,
  GraduationCap,
  Lock,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { currentSchoolYear, type Course, type CourseResourceType, type CourseVisibilityFilter } from '@/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CourseForm } from '@/features/courses/CourseForm';
import { CourseAssetUpload, CourseAssets } from '@/features/courses/CourseAssets';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  EmptyState,
  FeedbackAlert,
  Input,
  LoadMoreButton,
  NativeSelect,
  buttonVariants,
} from '@/components/ui';
import mathBlackboardImg from '@/assets/images/math_blackboard_students_real_1797577568987.jpg';
import scienceLabImg from '@/assets/images/science_lab_students_real_1797577569504.jpg';
import languagesLibraryImg from '@/assets/images/languages_library_books_real_1797577567401.jpg';

type FilterTab = 'TOUT' | CourseResourceType;

const FILTER_TABS: Array<{ value: FilterTab; label: string }> = [
  { value: 'TOUT', label: 'Tous' },
  { value: 'LECON', label: 'Leçons' },
  { value: 'EXERCICE', label: 'Exercices' },
  { value: 'EXAMEN', label: 'Examens' },
];

const VALID_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const CONTENT_TILE_ACCENTS = [
  'bg-[#E06D53] text-white',
  'bg-[#E6B34B] text-[#1E2430]',
  'bg-[#3E7B88] text-white',
  'bg-[#1E2430] text-white',
];

function resolveSubjectIllustration(course: Course): string {
  const haystack = `${course.matiere} ${course.illustration ?? ''}`.toLocaleLowerCase('fr');
  if (/math|kajy|calcul|geometr|algebre|equations|fractions/.test(haystack)) {
    return mathBlackboardImg;
  }
  if (/physique|chimie|svt|science|biolog|mouvement/.test(haystack)) {
    return scienceLabImg;
  }
  return languagesLibraryImg;
}

function SubjectIcon({ subject, className }: { subject: string; className?: string }) {
  const normalized = subject.toLocaleLowerCase('fr');
  if (/math|kajy/.test(normalized)) return <Calculator className={className} />;
  if (/physique|chimie|svt|science/.test(normalized)) return <FlaskConical className={className} />;
  if (/hist|geo|lang|anglais|fran|malagasy/.test(normalized)) return <Globe className={className} />;
  return <BookOpen className={className} />;
}

function CourseCardThumbnail({ course }: { course: Course }) {
  const videoId = course.videoId && VALID_VIDEO_ID.test(course.videoId) ? course.videoId : null;
  const editorialSrc = resolveSubjectIllustration(course);
  const [imgSrc, setImgSrc] = useState(
    videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : editorialSrc,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setImgSrc(videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : editorialSrc);
  }, [editorialSrc, videoId]);

  return (
    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-[#FAF7F2]">
      {!failed ? (
        <img
          src={imgSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (imgSrc !== editorialSrc) {
              setImgSrc(editorialSrc);
            } else {
              setFailed(true);
            }
          }}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-accent text-primary">
          <GraduationCap className="h-6 w-6" />
        </div>
      )}
    </div>
  );
}

export function CoursesView() {
  const {
    http,
    user,
    classes,
    notify,
    refreshPublicCourses,
    pendingCourseSelection,
    clearPendingCourseSelection,
  } = useApp();
  const queryClient = useQueryClient();

  const [filterClassId, setFilterClassId] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<CourseVisibilityFilter>('ALL');
  const [activeType, setActiveType] = useState<FilterTab>('TOUT');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [quizSelection, setQuizSelection] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [completingCourseId, setCompletingCourseId] = useState<string | null>(null);
  const [togglingVisibilityId, setTogglingVisibilityId] = useState<string | null>(null);

  const insightsQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'dashboard-insights'),
    queryFn: async () => (await http.getDashboardInsights()).insights,
    enabled: Boolean(user?.id && user.role !== 'SUPERADMIN'),
  });
  const completedCourseIds = useMemo(
    () => new Set(insightsQuery.data?.completedCourseIds ?? []),
    [insightsQuery.data?.completedCourseIds],
  );

  const [showForm, setShowForm] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [classeId, setClasseId] = useState('');
  const [description, setDescription] = useState('');
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear());
  const [resourceType, setResourceType] = useState<CourseResourceType>('LECON');
  const [chapter, setChapter] = useState('');
  const [videoId, setVideoId] = useState('');
  const [videoCredit, setVideoCredit] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assetFile, setAssetFile] = useState<File | null>(null);
  const [uploadingCourseId, setUploadingCourseId] = useState<string | null>(null);

  const coursesQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(
      user?.id ?? '',
      'course-list-v2',
      filterClassId,
      visibilityFilter,
      activeType,
      selectedSubject,
    ),
    queryFn: async ({ pageParam }) =>
      http.listCourses({
        ...(filterClassId ? { classeId: filterClassId } : {}),
        ...(visibilityFilter !== 'ALL' ? { visibility: visibilityFilter } : {}),
        ...(activeType !== 'TOUT' ? { typeRessource: activeType } : {}),
        ...(selectedSubject ? { matiere: selectedSubject } : {}),
        ...(searchTerm.trim() ? { search: searchTerm.trim() } : {}),
        cursor: pageParam,
        limit: 40,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.courses.hasMore ? lastPage.courses.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
    meta: { persist: true },
  });

  const allCourses = coursesQuery.data?.pages.flatMap((page) => page.courses.items) ?? [];
  const filteredCourses = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('fr');
    if (!q) return allCourses;
    return allCourses.filter((course) =>
      [course.titre, course.matiere, course.description, course.classeNom ?? '']
        .some((value) => value.toLocaleLowerCase('fr').includes(q)),
    );
  }, [allCourses, searchTerm]);

  const subjects = useMemo(() => {
    const serverSubjects = coursesQuery.data?.pages[0]?.courses.subjects ?? [];
    if (serverSubjects.length > 0) return serverSubjects;
    return Array.from(new Set(allCourses.map((course) => course.matiere))).sort((a, b) =>
      a.localeCompare(b, 'fr'),
    );
  }, [allCourses, coursesQuery.data]);

  const targetedCourseQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'targeted-course', selectedCourseId ?? ''),
    queryFn: async () =>
      (await http.listCourses({ courseId: selectedCourseId!, limit: 1 })).courses.items[0] ?? null,
    enabled: Boolean(
      user?.id
      && selectedCourseId
      && !filteredCourses.some((course) => course.id === selectedCourseId),
    ),
  });

  const selectedCourse = useMemo(
    () =>
      filteredCourses.find((course) => course.id === selectedCourseId)
      ?? (targetedCourseQuery.data?.id === selectedCourseId ? targetedCourseQuery.data : null)
      ?? filteredCourses[0]
      ?? null,
    [filteredCourses, selectedCourseId, targetedCourseQuery.data],
  );

  useEffect(() => {
    if (!pendingCourseSelection) return;
    setSelectedCourseId(pendingCourseSelection.courseId);
    if (pendingCourseSelection.search) {
      setSearchOpen(true);
      setSearchTerm(pendingCourseSelection.search);
    }
    clearPendingCourseSelection();
  }, [clearPendingCourseSelection, pendingCourseSelection]);

  const moduleCourses = useMemo(() => {
    if (!selectedCourse) return [];
    const sameSubjectAndClass = allCourses.filter(
      (course) =>
        course.classeId === selectedCourse.classeId &&
        course.matiere === selectedCourse.matiere,
    );
    return sameSubjectAndClass.length > 0 ? sameSubjectAndClass : [selectedCourse];
  }, [allCourses, selectedCourse]);

  useEffect(() => {
    setVideoPlaying(false);
    setQuizSelection(null);
    setQuizFeedback(null);
  }, [selectedCourse?.id]);

  const markCourseComplete = async (courseId: string, quizScore?: number) => {
    if (completingCourseId === courseId) return;
    setCompletingCourseId(courseId);
    try {
      const { completion } = await http.completeCourse(courseId, {
        ...(quizScore !== undefined ? { quizScore } : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'dashboard-insights') }),
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'leaderboard') }),
      ]);
      if (!completion.alreadyCompleted) {
        notify(`Leçon validée · +${completion.xpEarned} XP gagnés !`, 'success');
      } else {
        notify('Leçon déjà validée dans votre progression.', 'info');
      }
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Validation impossible.', 'error');
    } finally {
      setCompletingCourseId(null);
    }
  };

  const startEditingCourse = (course: Course) => {
    setEditingCourseId(course.id);
    setTitre(course.titre);
    setMatiere(course.matiere);
    setClasseId(course.classeId);
    setDescription(course.description);
    setSchoolYear(course.anneeScolaire ?? currentSchoolYear());
    setResourceType(course.typeRessource ?? 'LECON');
    setChapter(course.chapitre ?? '');
    setVideoId(course.videoId ?? '');
    setVideoCredit(course.videoCredit ?? '');
    setIsPublic(course.isPublic ?? false);
    setAssetFile(null);
    setShowForm(true);
  };

  const loading = coursesQuery.isPending;
  const effectiveClassId = classeId || user?.classeId || classes[0]?.id || '';

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setTitre('');
    setMatiere('');
    setClasseId('');
    setDescription('');
    setSchoolYear(currentSchoolYear());
    setResourceType('LECON');
    setChapter('');
    setVideoId('');
    setVideoCredit('');
    setIsPublic(true);
    setAssetFile(null);
  };

  const uploadAsset = async (courseId: string, file: File) => {
    setUploadingCourseId(courseId);
    try {
      await http.uploadCourseAsset(courseId, file);
      notify('Média public ajouté sur GitHub.', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2') }),
        refreshPublicCourses(),
      ]);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Envoi du média impossible.', 'error');
    } finally {
      setUploadingCourseId(null);
    }
  };

  const toggleCourseVisibility = async (course: Course) => {
    if (togglingVisibilityId === course.id) return;
    const nextPublic = !course.isPublic;
    setTogglingVisibilityId(course.id);
    try {
      await http.setCourseVisibility(course.id, nextPublic);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2') }),
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'targeted-course') }),
        refreshPublicCourses(),
      ]);
      notify(
        nextPublic
          ? 'Ce cours est maintenant public sur la page d’accueil.'
          : 'Ce cours est désormais réservé aux élèves connectés de sa classe.',
        'success',
      );
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Modification de visibilité impossible.', 'error');
    } finally {
      setTogglingVisibilityId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const input = {
        titre,
        matiere,
        classeId: effectiveClassId,
        description,
        anneeScolaire: schoolYear,
        typeRessource: resourceType,
        chapitre: chapter.trim() || undefined,
        isPublic: user?.role === 'SUPERADMIN' ? isPublic : false,
        videoId: videoId.trim() || undefined,
        videoCredit: videoCredit.trim() || undefined,
      };
      const { course } = editingCourseId
        ? await http.updateCourse(editingCourseId, input)
        : await http.createCourse(input);
      let uploadFailed = false;
      if (assetFile) {
        try {
          await http.uploadCourseAsset(course.id, assetFile);
        } catch (err) {
          uploadFailed = true;
          notify(
            err instanceof HttpApiError
              ? `Cours créé, mais le média n’a pas été envoyé : ${err.message}`
              : 'Cours créé, mais le média n’a pas été envoyé.',
            'error',
          );
        }
      }
      setTitre('');
      setMatiere('');
      setDescription('');
      setChapter('');
      setVideoId('');
      setVideoCredit('');
      setIsPublic(true);
      setAssetFile(null);
      setShowForm(false);
      setEditingCourseId(null);
      setSelectedCourseId(course.id);
      if (!uploadFailed) notify(editingCourseId ? 'Cours modifié.' : 'Cours ajouté à la classe.', 'success');
      await queryClient.invalidateQueries({
        queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2'),
      });
      if (user?.role === 'SUPERADMIN' && isPublic) {
        await refreshPublicCourses();
      }
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeVideoId =
    selectedCourse?.videoId && VALID_VIDEO_ID.test(selectedCourse.videoId)
      ? selectedCourse.videoId
      : null;

  return (
    <div className="space-y-5">
      {showForm && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {editingCourseId ? 'Modifier le cours' : 'Ajouter un nouveau cours'}
            </h2>
            <Button type="button" variant="ghost" size="icon" onClick={() => {
              setShowForm(false);
              resetCourseForm();
            }} aria-label="Fermer le formulaire">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CourseForm
            classes={classes}
            classId={effectiveClassId}
            title={titre}
            subject={matiere}
            description={description}
            schoolYear={schoolYear}
            resourceType={resourceType}
            chapter={chapter}
            videoId={videoId}
            videoCredit={videoCredit}
            isPublic={isPublic}
            assetFile={assetFile}
            isSuperadmin={user?.role === 'SUPERADMIN'}
            isEditing={Boolean(editingCourseId)}
            saving={saving}
            onClassIdChange={setClasseId}
            onTitleChange={setTitre}
            onSubjectChange={setMatiere}
            onDescriptionChange={setDescription}
            onSchoolYearChange={setSchoolYear}
            onResourceTypeChange={setResourceType}
            onChapterChange={setChapter}
            onVideoIdChange={setVideoId}
            onVideoCreditChange={setVideoCredit}
            onPublicChange={(value) => {
              setIsPublic(value);
              if (!value) setAssetFile(null);
            }}
            onAssetChange={setAssetFile}
            onSubmit={handleCreate}
          />
        </div>
      )}

      {coursesQuery.error && (
        <FeedbackAlert tone="error">
          {coursesQuery.error instanceof HttpApiError
            ? coursesQuery.error.message
            : 'Erreur de chargement des cours.'}
        </FeedbackAlert>
      )}

      <div className="grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
        {/* Left Master Panel: Title, Filter Tabs, Subject Strip, Stacked Course Cards */}
        <section
          aria-label="Catalogue des cours"
          className="flex flex-col rounded-2xl border border-border bg-card lg:max-h-[calc(100vh-8.5rem)]"
        >
          <div className="space-y-3 border-b border-border p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                  Cours
                </h2>
                <p className="text-xs text-muted-foreground">
                  {user?.role === 'SUPERADMIN'
                    ? 'Programme officiel et ressources'
                    : `Classe : ${user?.classeNom ?? 'Non définie'}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Rechercher un cours"
                  onClick={() => setSearchOpen((open) => !open)}
                >
                  <Search className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (showForm) {
                      setShowForm(false);
                      resetCourseForm();
                    } else {
                      resetCourseForm();
                      setShowForm(true);
                    }
                  }}
                  className="whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Ajouter</span>
                </Button>
              </div>
            </div>

            {searchOpen && (
              <Input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Rechercher un chapitre, une matière..."
                className="h-9 bg-background text-sm"
              />
            )}

            {user?.role === 'SUPERADMIN' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <NativeSelect
                  value={filterClassId}
                  onChange={(event) => setFilterClassId(event.target.value)}
                  aria-label="Filtrer par classe"
                  className="h-9 w-full bg-background text-sm"
                >
                  <option value="">Toutes les classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nom} · {c.niveau}
                    </option>
                  ))}
                </NativeSelect>
                <NativeSelect
                  value={visibilityFilter}
                  onChange={(event) => setVisibilityFilter(event.target.value as CourseVisibilityFilter)}
                  aria-label="Filtrer par visibilité"
                  className="h-9 w-full bg-background text-sm"
                >
                  <option value="ALL">Publics et privés</option>
                  <option value="PRIVATE">Privés (classe)</option>
                  <option value="PUBLIC">Publics (accueil)</option>
                </NativeSelect>
              </div>
            )}

            {/* Underline Filter Tabs */}
            <div className="flex items-center gap-5 border-b border-border pt-1" role="tablist" aria-label="Filtrer par type">
              {FILTER_TABS.map((tab) => {
                const active = activeType === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveType(tab.value)}
                    className={`whitespace-nowrap shrink-0 border-b-2 pb-2 text-xs font-semibold transition-colors ${active
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Subject Filter Bar */}
            {subjects.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedSubject('')}
                  className={`inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${selectedSubject === ''
                    ? 'bg-accent text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Toutes</span>
                </button>
                {subjects.map((subject) => {
                  const active = selectedSubject === subject;
                  return (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => setSelectedSubject(active ? '' : subject)}
                      className={`inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${active
                        ? 'bg-accent text-primary font-semibold'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                      <SubjectIcon subject={subject} className="h-3.5 w-3.5" />
                      <span>{subject}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Course Cards List */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 sm:p-4">
            {loading ? (
              [1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-xl border border-border bg-muted/40" />
              ))
            ) : filteredCourses.length === 0 ? (
              <div className="py-6">
                <EmptyState
                  title="Aucun cours disponible"
                  message={
                    user?.role === 'SUPERADMIN'
                      ? 'Publiez un programme officiel dans Administration ONG ou cliquez sur « Ajouter ».'
                      : 'Ajoutez un premier cours ou attendez la publication du programme de votre classe.'
                  }
                />
              </div>
            ) : (
              filteredCourses.map((course) => {
                const isSelected = selectedCourse?.id === course.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`flex w-full items-start gap-3.5 rounded-xl border p-3 text-left transition-colors ${isSelected
                      ? 'border-primary/40 bg-accent/45 shadow-sm'
                      : 'border-border bg-background/50 hover:bg-muted/50'
                      }`}
                  >
                    <CourseCardThumbnail course={course} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-sm font-semibold text-foreground">
                        {course.titre}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {course.description}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 truncate text-[11px] font-medium text-muted-foreground tabular-nums">
                        <span>{course.classeNom ?? 'Classe'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.matiere}</span>
                        <span aria-hidden="true">·</span>
                        <span className={course.isPublic ? 'text-primary font-semibold' : ''}>
                          {course.isPublic ? 'Public' : 'Privé'}
                        </span>
                        {course.videoDuration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{course.videoDuration}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })
            )}

            <LoadMoreButton
              hasNextPage={coursesQuery.hasNextPage}
              isFetching={coursesQuery.isFetchingNextPage}
              onLoadMore={() => void coursesQuery.fetchNextPage()}
              label="Charger plus de cours"
            />
          </div>
        </section>

        {/* Right Detail Panel: 16:9 Video Player, Attribution, Course's Content List */}
        <section
          aria-label={user?.role === 'SUPERADMIN' ? 'Gestion du cours sélectionné' : 'Lecteur et détails du cours'}
          className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          {user?.role === 'SUPERADMIN' ? (
            selectedCourse ? (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {selectedCourse.classeNom} · {selectedCourse.matiere} · {selectedCourse.anneeScolaire}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold">{selectedCourse.titre}</h2>
                  {selectedCourse.chapitre && (
                    <p className="mt-1 text-sm font-medium text-muted-foreground">{selectedCourse.chapitre}</p>
                  )}
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                    {selectedCourse.description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
                  <Button type="button" size="sm" onClick={() => startEditingCourse(selectedCourse)}>
                    <Pencil className="h-4 w-4" />
                    <span>Modifier le cours</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={togglingVisibilityId === selectedCourse.id}
                    onClick={() => void toggleCourseVisibility(selectedCourse)}
                  >
                    {selectedCourse.isPublic ? <Lock className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{selectedCourse.isPublic ? 'Passer en privé' : 'Rendre public'}</span>
                  </Button>
                  {selectedCourse.isPublic && (
                    <CourseAssetUpload
                      courseId={selectedCourse.id}
                      disabled={uploadingCourseId === selectedCourse.id}
                      onUpload={uploadAsset}
                    />
                  )}
                </div>
                {selectedCourse.assets && selectedCourse.assets.length > 0 && (
                  <CourseAssets assets={selectedCourse.assets} />
                )}
              </div>
            ) : (
              <div className="py-16">
                <EmptyState title="Sélectionnez un cours" message="Choisissez un cours dans la liste pour le modifier." />
              </div>
            )
          ) : selectedCourse ? (
            <div className="space-y-6">
              {/* Video Player Stage */}
              <div className="overflow-hidden rounded-2xl bg-[#111318]">
                {activeVideoId && videoPlaying ? (
                  <iframe
                    title={`Vidéo : ${selectedCourse.titre}`}
                    src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?autoplay=1`}
                    loading="eager"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="aspect-video w-full"
                  />
                ) : activeVideoId ? (
                  <button
                    type="button"
                    onClick={() => setVideoPlaying(true)}
                    aria-label={`Lire la vidéo du cours : ${selectedCourse.titre}`}
                    className="group relative block aspect-video w-full overflow-hidden bg-[#1E2430] text-white"
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${activeVideoId}/hqdefault.jpg`}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        event.currentTarget.src = resolveSubjectIllustration(selectedCourse);
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 group-hover:scale-105">
                        <Play className="ml-1 h-7 w-7 fill-current" />
                      </span>
                      <span className="text-sm font-semibold">
                        {selectedCourse.videoTitle ?? 'Lancer la vidéo du cours'}
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-[#FAF7F2]">
                    <img
                      src={resolveSubjectIllustration(selectedCourse)}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-white">
                      <div>
                        <p className="text-xs font-medium text-white/80">
                          {selectedCourse.matiere} · {selectedCourse.classeNom}
                        </p>
                        <p className="font-display text-lg font-semibold">
                          Vidéo explicative à associer ou rechercher
                        </p>
                      </div>
                      {selectedCourse.youtubeSearchUrl && (
                        <a
                          href={selectedCourse.youtubeSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({ size: 'sm' })}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Ouvrir sur YouTube</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Metadata + Title + Description */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-primary tabular-nums">
                  <span>{selectedCourse.matiere}</span>
                  <span aria-hidden="true" className="text-muted-foreground">·</span>
                  <span>{selectedCourse.classeNom ?? 'Classe'}</span>
                  <span aria-hidden="true" className="text-muted-foreground">·</span>
                  <span>{selectedCourse.anneeScolaire ?? currentSchoolYear()}</span>
                  <span aria-hidden="true" className="text-muted-foreground">·</span>
                  <span className={selectedCourse.isPublic ? 'text-primary' : 'text-muted-foreground'}>
                    {selectedCourse.isPublic ? 'Cours public' : 'Privé · classe uniquement'}
                  </span>
                  {selectedCourse.videoDuration && (
                    <>
                      <span aria-hidden="true" className="text-muted-foreground">·</span>
                      <span>Vidéo {selectedCourse.videoDuration}</span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
                  {selectedCourse.titre}
                </h1>

                <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {selectedCourse.description}
                </p>

                {/* Author & Video Source Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-bold text-primary">
                      {(selectedCourse.videoCredit ?? selectedCourse.auteurNom).slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {selectedCourse.videoCredit ?? selectedCourse.auteurNom}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedCourse.officialProgramId
                          ? 'Conforme au programme officiel MEN'
                          : 'Ressource partagée de la classe'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      variant={completedCourseIds.has(selectedCourse.id) ? 'outline' : 'default'}
                      disabled={completingCourseId === selectedCourse.id}
                      onClick={() => void markCourseComplete(selectedCourse.id)}
                      className="whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {completedCourseIds.has(selectedCourse.id)
                          ? 'Leçon terminée'
                          : 'Marquer terminé (+25 XP)'}
                      </span>
                    </Button>
                    {(activeVideoId || selectedCourse.youtubeSearchUrl) && (
                      <a
                        href={
                          activeVideoId
                            ? `https://www.youtube.com/watch?v=${activeVideoId}`
                            : selectedCourse.youtubeSearchUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-primary" />
                        <span>Voir sur YouTube</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Course's Content / Chapter Sequence */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Contenu du cours
                  </h2>
                  <p className="text-xs font-medium text-muted-foreground tabular-nums">
                    {moduleCourses.length} leçon{moduleCourses.length > 1 ? 's' : ''} · {selectedCourse.matiere}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {moduleCourses.map((item, index) => {
                    const isCurrent = item.id === selectedCourse.id;
                    const tileColor = CONTENT_TILE_ACCENTS[index % CONTENT_TILE_ACCENTS.length];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(item.id);
                          setVideoPlaying(Boolean(item.videoId && VALID_VIDEO_ID.test(item.videoId)));
                        }}
                        className={`flex w-full items-center gap-4 rounded-xl border p-3 text-left transition-colors ${isCurrent
                          ? 'border-primary/40 bg-accent/40'
                          : 'border-border bg-background/40 hover:bg-muted/50'
                          }`}
                      >
                        <div
                          className={`flex h-12 w-14 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold tabular-nums ${tileColor}`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {item.titre}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {item.videoTitle ?? item.description}
                          </p>
                        </div>
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${isCurrent
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-foreground text-background'
                            }`}
                        >
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Quiz Check */}
              {selectedCourse.quiz && selectedCourse.quiz.length > 0 && (
                <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      Vérifier mes acquis
                    </h3>
                    {quizFeedback === 'correct' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Bonne réponse
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground">{selectedCourse.quiz[0]!.question}</p>
                  <div className="space-y-2">
                    {selectedCourse.quiz[0]!.options.map((option, optionIndex) => (
                      <label
                        key={option}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-xs leading-relaxed text-foreground hover:bg-muted/40"
                      >
                        <input
                          type="radio"
                          name={`course-quiz-${selectedCourse.id}`}
                          checked={quizSelection === optionIndex}
                          onChange={() => {
                            setQuizSelection(optionIndex);
                            const correct = optionIndex === selectedCourse.quiz![0]!.correctIndex;
                            setQuizFeedback(correct ? 'correct' : 'wrong');
                            if (correct && !completedCourseIds.has(selectedCourse.id)) {
                              void markCourseComplete(selectedCourse.id, 100);
                            }
                          }}
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                  {quizFeedback === 'wrong' && (
                    <p className="text-xs font-medium text-destructive">
                      Ce n’est pas tout à fait cela. Relisez les objectifs du chapitre puis réessayez.
                    </p>
                  )}
                </div>
              )}

              {selectedCourse.assets && selectedCourse.assets.length > 0 && (
                <CourseAssets assets={selectedCourse.assets} />
              )}
            </div>
          ) : (
            <div className="py-16">
              <EmptyState
                title="Sélectionnez un cours"
                message="Choisissez un cours dans la liste de gauche pour lancer sa vidéo et consulter son contenu."
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
