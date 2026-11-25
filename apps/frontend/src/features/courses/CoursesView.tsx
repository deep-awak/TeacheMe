import React, { useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { currentSchoolYear, type CourseResourceType } from '@teachme/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CourseForm } from '@/features/courses/CourseForm';
import { CourseAdminCard } from '@/features/courses/CourseAdminCard';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  EmptyState,
  FeedbackAlert,
  LoadMoreButton,
  NativeSelect,
  PageHeader,
} from '@/components/ui';

export function CoursesView() {
  const { http, user, classes, notify, refreshPublicCourses } = useApp();
  const queryClient = useQueryClient();
  const [filterClassId, setFilterClassId] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [classeId, setClasseId] = useState('');
  const [description, setDescription] = useState('');
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear());
  const [resourceType, setResourceType] = useState<CourseResourceType>('LECON');
  const [chapter, setChapter] = useState('');
  const [videoId, setVideoId] = useState('');
  const [videoCredit, setVideoCredit] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assetFile, setAssetFile] = useState<File | null>(null);
  const [uploadingCourseId, setUploadingCourseId] = useState<string | null>(null);

  const coursesQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2', filterClassId),
    queryFn: async ({ pageParam }) =>
      http.listCourses({
        ...(filterClassId ? { classeId: filterClassId } : {}),
        cursor: pageParam,
        limit: 20,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.courses.hasMore ? lastPage.courses.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
    meta: { persist: true },
  });
  const courses = coursesQuery.data?.pages.flatMap((page) => page.courses.items) ?? [];
  const loading = coursesQuery.isPending;

  const effectiveClassId = classeId || user?.classeId || classes[0]?.id || '';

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { course } = await http.createCourse({
        titre,
        matiere,
        classeId: effectiveClassId,
        description,
        anneeScolaire: schoolYear,
        typeRessource: resourceType,
        chapitre: chapter.trim() || undefined,
        isPublic: user?.role === 'SUPERADMIN' && isPublic,
        videoId: videoId.trim() || undefined,
        videoCredit: videoCredit.trim() || undefined,
      });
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
      setIsPublic(false);
      setAssetFile(null);
      setShowForm(false);
      if (!uploadFailed) notify('Cours ajouté à la classe.', 'success');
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cours & Classes"
        description={
          user?.role === 'SUPERADMIN'
            ? 'Vue globale de tous les cours par classe.'
            : `Cours rattachés à votre classe (${user?.classeNom ?? 'Non définie'}).`
        }
        actions={
          <>
            {user?.role === 'SUPERADMIN' && (
              <NativeSelect
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                aria-label="Filtrer par classe"
                className="h-9 w-auto bg-card"
              >
                <option value="">Toutes les classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </NativeSelect>
            )}
            <Button type="button" onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              <span>{showForm ? 'Fermer' : 'Ajouter un cours'}</span>
            </Button>
          </>
        }
      />

      {showForm && (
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
      )}

      {coursesQuery.error && (
        <FeedbackAlert tone="error">
          {coursesQuery.error instanceof HttpApiError ? coursesQuery.error.message : 'Erreur de chargement des cours.'}
        </FeedbackAlert>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          title="Aucun cours pour cette classe"
          message="Ajoutez un premier cours afin d’organiser vos révisions par matière."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <CourseAdminCard
              key={course.id}
              course={course}
              isSuperadmin={user?.role === 'SUPERADMIN'}
              uploading={uploadingCourseId === course.id}
              onUpload={uploadAsset}
            />
          ))}
        </div>
      )}

      <LoadMoreButton
        hasNextPage={coursesQuery.hasNextPage}
        isFetching={coursesQuery.isFetchingNextPage}
        onLoadMore={() => void coursesQuery.fetchNextPage()}
        label="Charger plus de cours"
      />
    </div>
  );
}
