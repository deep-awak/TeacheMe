import React, { useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus } from 'lucide-react';
import { currentSchoolYear, type CourseResourceType } from '@teachme/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CourseForm } from '@/features/courses/CourseForm';
import { CourseAdminCard } from '@/features/courses/CourseAdminCard';
import { queryKeys } from '@/lib/queryKeys';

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
    queryKey: queryKeys.privateData(user?.id ?? '', 'courses', filterClassId),
    queryFn: async ({ pageParam }) => http.listCourses({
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
        queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'courses') }),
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
        queryKey: queryKeys.privateData(user?.id ?? '', 'courses'),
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Cours & Classes</h2>
          <p className="text-sm text-[#525C6E]">
            {user?.role === 'SUPERADMIN'
              ? 'Vue globale de tous les cours par classe.'
              : `Cours rattachés à votre classe (${user?.classeNom ?? 'Non définie'}).`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'SUPERADMIN' && (
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              aria-label="Filtrer par classe"
              className="rounded-lg border border-[#E7E3DD] bg-white px-3 py-2 text-sm text-[#1E2430]"
            >
              <option value="">Toutes les classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer' : 'Ajouter un cours'}</span>
          </button>
        </div>
      </div>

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
          onPublicChange={(value) => { setIsPublic(value); if (!value) setAssetFile(null); }}
          onAssetChange={setAssetFile}
          onSubmit={handleCreate}
        />
      )}

      {coursesQuery.error && (
        <p role="alert" className="rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">
          {coursesQuery.error instanceof HttpApiError ? coursesQuery.error.message : 'Erreur de chargement des cours.'}
        </p>
      )}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
          <BookOpen className="h-8 w-8 text-[#788296] mx-auto" />
          <p className="font-display font-semibold text-[#1E2430]">Aucun cours pour cette classe</p>
          <p className="text-sm text-[#525C6E]">
            Ajoutez un premier cours afin d’organiser vos révisions par matière.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
      {coursesQuery.hasNextPage && (
        <div className="text-center">
          <button type="button" disabled={coursesQuery.isFetchingNextPage} onClick={() => void coursesQuery.fetchNextPage()} className="rounded-full border border-[#E7E3DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E] disabled:opacity-60">
            {coursesQuery.isFetchingNextPage ? 'Chargement…' : 'Charger plus de cours'}
          </button>
        </div>
      )}
    </div>
  );
}
