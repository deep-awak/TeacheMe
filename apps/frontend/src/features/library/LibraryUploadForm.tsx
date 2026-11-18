import type { FormEvent } from 'react';
import type { LibraryFolder } from '@teachme/shared';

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
    <form onSubmit={props.onSubmit} className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <h3 className="font-display font-semibold text-base text-[#1E2430]">Ajouter un cours, exercice ou vidéo (PDF, Office, MP4/WebM, ou note texte)</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block text-xs font-medium text-[#525C6E]">Titre<input required value={title} onChange={(event) => props.onTitleChange(event.target.value)} placeholder="Ex: Fiche révision trigonométrie" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
        <label className="block text-xs font-medium text-[#525C6E]">Matière<input required value={subject} onChange={(event) => props.onSubjectChange(event.target.value)} placeholder="Ex: Mathématiques" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
      </div>
      <label htmlFor="upload-folder" className="mb-1 block text-xs font-medium text-[#525C6E]">Enregistrer dans le dossier
        <select id="upload-folder" value={folderId} onChange={(event) => props.onFolderChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm sm:max-w-sm">
          {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nom}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <label className="block text-xs font-medium text-[#525C6E]">
          Fichier (PDF, .docx, .pptx, .xlsx, .mp4, .txt)
          <input type="file" onChange={(event) => props.onFileChange(event.target.files?.[0] ?? null)} className="mt-1 w-full text-sm text-[#525C6E] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#E7E3DD] file:bg-[#FAF9F7] file:text-xs file:font-medium file:text-[#1E2430]" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Ou rédiger directement une note d’étude
          <textarea rows={3} value={noteContent} onChange={(event) => props.onNoteChange(event.target.value)} placeholder="Résumé du cours, formules clés, corrigé..." disabled={Boolean(file)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm disabled:opacity-50" />
        </label>
      </div>
      <div className="flex justify-end">
        <button type="submit" disabled={uploading} className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap">{uploading ? 'Chiffrement et envoi...' : 'Enregistrer dans ma bibliothèque'}</button>
      </div>
    </form>
  );
}
