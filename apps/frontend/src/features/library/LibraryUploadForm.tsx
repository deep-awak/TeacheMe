import type { FormEvent } from 'react';
import type { LibraryFolder } from '@teachme/shared';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  NativeSelect,
  Textarea,
} from '@/components/ui';

type Props = {
  folders: LibraryFolder[];
  folderId: string;
  title: string;
  subject: string;
  file: File | null;
  noteContent: string;
  uploading: boolean;
  onFolderChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
  onFileChange: (file: File | null) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function LibraryUploadForm(props: Props) {
  const { folders, folderId, title, subject, file, noteContent, uploading } = props;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">
          Ajouter un cours, exercice ou vidéo (PDF, Office, MP4/WebM, ou note texte)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={props.onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Titre" htmlFor="upload-title">
              <Input
                id="upload-title"
                required
                value={title}
                onChange={(event) => props.onTitleChange(event.target.value)}
                placeholder="Ex: Fiche révision trigonométrie"
              />
            </FormField>
            <FormField label="Matière" htmlFor="upload-subject">
              <Input
                id="upload-subject"
                required
                value={subject}
                onChange={(event) => props.onSubjectChange(event.target.value)}
                placeholder="Ex: Mathématiques"
              />
            </FormField>
          </div>

          <FormField label="Enregistrer dans le dossier" htmlFor="upload-folder" className="sm:max-w-sm">
            <NativeSelect
              id="upload-folder"
              value={folderId}
              onChange={(event) => props.onFolderChange(event.target.value)}
            >
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.nom}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <FormField
              label="Fichier (PDF, .docx, .pptx, .xlsx, .mp4, .txt)"
              htmlFor="upload-file"
            >
              <Input
                id="upload-file"
                type="file"
                onChange={(event) => props.onFileChange(event.target.files?.[0] ?? null)}
                className="h-auto py-2"
              />
            </FormField>
            <FormField
              label="Ou rédiger directement une note d’étude"
              htmlFor="upload-note"
            >
              <Textarea
                id="upload-note"
                rows={3}
                value={noteContent}
                onChange={(event) => props.onNoteChange(event.target.value)}
                placeholder="Résumé du cours, formules clés, corrigé..."
                disabled={Boolean(file)}
              />
            </FormField>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={uploading}>
              {uploading ? 'Chiffrement et envoi...' : 'Enregistrer dans ma bibliothèque'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
