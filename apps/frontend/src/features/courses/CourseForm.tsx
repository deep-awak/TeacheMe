import type { FormEvent } from 'react';
import { type CourseResourceType, type SchoolClass } from '@teachme/shared';

type CourseFormProps = {
  classes: SchoolClass[];
  classId: string;
  title: string;
  subject: string;
  description: string;
  schoolYear: string;
  resourceType: CourseResourceType;
  chapter: string;
  videoId: string;
  videoCredit: string;
  isPublic: boolean;
  assetFile: File | null;
  isSuperadmin: boolean;
  saving: boolean;
  onClassIdChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSchoolYearChange: (value: string) => void;
  onResourceTypeChange: (value: CourseResourceType) => void;
  onChapterChange: (value: string) => void;
  onVideoIdChange: (value: string) => void;
  onVideoCreditChange: (value: string) => void;
  onPublicChange: (value: boolean) => void;
  onAssetChange: (value: File | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function CourseForm({
  classes,
  classId,
  title,
  subject,
  description,
  schoolYear,
  resourceType,
  chapter,
  videoId,
  videoCredit,
  isPublic,
  assetFile,
  isSuperadmin,
  saving,
  onClassIdChange,
  onTitleChange,
  onSubjectChange,
  onDescriptionChange,
  onSchoolYearChange,
  onResourceTypeChange,
  onChapterChange,
  onVideoIdChange,
  onVideoCreditChange,
  onPublicChange,
  onAssetChange,
  onSubmit,
}: CourseFormProps) {
  return (
    <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <h3 className="font-display font-semibold text-base text-[#1E2430]">Nouveau cours pédagogique</h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block text-xs font-medium text-[#525C6E]">
          Type de ressource
          <select value={resourceType} onChange={(event) => onResourceTypeChange(event.target.value as CourseResourceType)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
            <option value="LECON">Leçon</option><option value="EXERCICE">Exercice</option><option value="EXAMEN">Examen</option><option value="CONCOURS">Concours</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Année scolaire
          <input required pattern="[0-9]{4}-[0-9]{4}" value={schoolYear} onChange={(event) => onSchoolYearChange(event.target.value)} placeholder="2026-2027" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Titre du cours
          <input required value={title} onChange={(event) => onTitleChange(event.target.value)} placeholder="Ex: Suites numériques" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Matière
          <input required value={subject} onChange={(event) => onSubjectChange(event.target.value)} placeholder="Ex: Mathématiques" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Classe
          <select value={classId} onChange={(event) => onClassIdChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
            {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-xs font-medium text-[#525C6E]">
        Chapitre ou partie du programme (facultatif)
        <input maxLength={120} value={chapter} onChange={(event) => onChapterChange(event.target.value)} placeholder="Ex. Nombres et calculs" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
      </label>
      <label className="block text-xs font-medium text-[#525C6E]">
        Objectifs et contenu
        <textarea required rows={2} value={description} onChange={(event) => onDescriptionChange(event.target.value)} placeholder="Notions abordées, exercices recommandés..." className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label htmlFor="course-video-id" className="block text-xs font-medium text-[#525C6E]">
          Identifiant de la vidéo YouTube (facultatif)
          <input id="course-video-id" inputMode="text" pattern="[A-Za-z0-9_-]{11}" value={videoId} onChange={(event) => onVideoIdChange(event.target.value)} placeholder="Ex. dQw4w9WgXcQ" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <span className="mt-1 block text-xs text-[#788296]">Collez uniquement les 11 caractères après « v= » dans l’adresse YouTube.</span>
        </label>
        <label htmlFor="course-video-credit" className="block text-xs font-medium text-[#525C6E]">
          Source de la vidéo (facultatif)
          <input id="course-video-credit" maxLength={80} value={videoCredit} onChange={(event) => onVideoCreditChange(event.target.value)} placeholder="Ex. Khan Academy Francophone" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
      </div>
      {isSuperadmin && (
        <div className="space-y-3">
          <label className="flex items-start gap-2 text-sm text-[#525C6E]">
            <input type="checkbox" checked={isPublic} onChange={(event) => onPublicChange(event.target.checked)} className="mt-0.5 accent-[#C43914]" />
            <span>Rendre ce cours accessible publiquement sur la page d’accueil.</span>
          </label>
          {isPublic && (
            <label className="block text-xs font-medium text-[#525C6E]">
              Ajouter un média public (image, vidéo ou PDF)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,application/pdf"
                onChange={(event) => onAssetChange(event.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm"
              />
              <span className="mt-1 block text-xs text-[#788296]">
                Dépôt public GitHub, dossier teachme/, 50 Mo max. Ne joignez aucun document personnel.
              </span>
              {assetFile && <span className="mt-1 block text-xs">{assetFile.name}</span>}
            </label>
          )}
        </div>
      )}
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap">
          {saving ? 'Enregistrement...' : 'Publier le cours'}
        </button>
      </div>
    </form>
  );
}
