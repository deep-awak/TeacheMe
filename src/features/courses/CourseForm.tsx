import type { FormEvent } from 'react';
import { type CourseResourceType, type SchoolClass } from '@/shared';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  NativeSelect,
  Textarea,
} from '@/components/ui';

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
  isEditing: boolean;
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
  isEditing,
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
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">
          {isEditing ? 'Modifier le cours pédagogique' : 'Nouveau cours pédagogique'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Type de ressource" htmlFor="course-type">
              <NativeSelect
                id="course-type"
                value={resourceType}
                onChange={(event) => onResourceTypeChange(event.target.value as CourseResourceType)}
              >
                <option value="LECON">Leçon</option>
                <option value="EXERCICE">Exercice</option>
                <option value="EXAMEN">Examen</option>
                <option value="CONCOURS">Concours</option>
              </NativeSelect>
            </FormField>
            <FormField label="Année scolaire" htmlFor="course-year">
              <Input
                id="course-year"
                required
                pattern="[0-9]{4}-[0-9]{4}"
                value={schoolYear}
                onChange={(event) => onSchoolYearChange(event.target.value)}
                placeholder="2026-2027"
              />
            </FormField>
            <FormField label="Titre du cours" htmlFor="course-title">
              <Input
                id="course-title"
                required
                value={title}
                onChange={(event) => onTitleChange(event.target.value)}
                placeholder="Ex: Suites numériques"
              />
            </FormField>
            <FormField label="Matière" htmlFor="course-subject">
              <Input
                id="course-subject"
                required
                value={subject}
                onChange={(event) => onSubjectChange(event.target.value)}
                placeholder="Ex: Mathématiques"
              />
            </FormField>
            <FormField label="Classe" htmlFor="course-class">
              <NativeSelect
                id="course-class"
                value={classId}
                onChange={(event) => onClassIdChange(event.target.value)}
              >
                {classId && !classes.some((schoolClass) => schoolClass.id === classId) && (
                  <option value={classId} disabled>Ancienne classe — à réaffecter</option>
                )}
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.nom}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <FormField label="Chapitre ou partie du programme (facultatif)" htmlFor="course-chapter">
            <Input
              id="course-chapter"
              maxLength={120}
              value={chapter}
              onChange={(event) => onChapterChange(event.target.value)}
              placeholder="Ex. Nombres et calculs"
            />
          </FormField>

          <FormField label="Objectifs et contenu" htmlFor="course-description">
            <Textarea
              id="course-description"
              required
              rows={2}
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
              placeholder="Notions abordées, exercices recommandés..."
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Identifiant de la vidéo YouTube (facultatif)"
              htmlFor="course-video-id"
              hint="Collez uniquement les 11 caractères après « v= » dans l’adresse YouTube."
            >
              <Input
                id="course-video-id"
                inputMode="text"
                pattern="[A-Za-z0-9_-]{11}"
                value={videoId}
                onChange={(event) => onVideoIdChange(event.target.value)}
                placeholder="Ex. dQw4w9WgXcQ"
              />
            </FormField>
            <FormField label="Source de la vidéo (facultatif)" htmlFor="course-video-credit">
              <Input
                id="course-video-credit"
                maxLength={80}
                value={videoCredit}
                onChange={(event) => onVideoCreditChange(event.target.value)}
                placeholder="Ex. Khan Academy Francophone"
              />
            </FormField>
          </div>

          {isSuperadmin && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
                <Checkbox
                  checked={isPublic}
                  onCheckedChange={(checked) => onPublicChange(Boolean(checked))}
                  className="mt-0.5"
                />
                <span>Rendre ce cours accessible publiquement sur la page d’accueil.</span>
              </label>
              {isPublic && (
                <FormField
                  label="Ajouter un média public (image, vidéo ou PDF)"
                  htmlFor="course-public-asset"
                  hint="Dépôt public GitHub, dossier teachme/, 50 Mo max. Ne joignez aucun document personnel."
                >
                  <Input
                    id="course-public-asset"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,application/pdf"
                    onChange={(event) => onAssetChange(event.target.files?.[0] ?? null)}
                    className="h-auto py-2"
                  />
                  {assetFile && <p className="mt-1 text-xs text-foreground">{assetFile.name}</p>}
                </FormField>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Enregistrement...' : isEditing ? 'Enregistrer les modifications' : 'Publier le cours'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
