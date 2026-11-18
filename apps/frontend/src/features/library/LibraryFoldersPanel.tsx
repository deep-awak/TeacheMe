import type { FormEvent } from 'react';
import { Folder, FolderPlus } from 'lucide-react';
import type { LibraryFolder, LibraryResource } from '@teachme/shared';

type Props = {
  folders: LibraryFolder[];
  resources: LibraryResource[];
  selectedFolderId: string | null;
  showCreateFolder: boolean;
  folderName: string;
  creatingFolder: boolean;
  onSelectFolder: (folderId: string | null) => void;
  onToggleCreate: () => void;
  onFolderNameChange: (value: string) => void;
  onCreateFolder: (event: FormEvent<HTMLFormElement>) => void;
};

export function LibraryFoldersPanel(props: Props) {
  const { folders, resources, selectedFolderId, showCreateFolder, folderName, creatingFolder } = props;
  return (
    <section aria-label="Dossiers de la bibliothèque" className="rounded-2xl border border-[#E7E3DD] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h3 className="font-display font-semibold text-base text-[#1E2430]">Mes dossiers</h3><p className="mt-1 text-xs text-[#788296]">Rangez vos ressources dans vos dossiers privés.</p></div>
        <button type="button" onClick={props.onToggleCreate} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-[#E7E3DD] px-3.5 py-2 text-sm font-medium text-[#A82E0E] transition hover:border-[#C43914] hover:bg-[#FDF2EE] sm:self-auto"><FolderPlus className="h-4 w-4" />{showCreateFolder ? 'Annuler' : 'Créer un dossier'}</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={selectedFolderId === null} onClick={() => props.onSelectFolder(null)} className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${selectedFolderId === null ? 'border-[#C43914] bg-[#FDF2EE] text-[#A82E0E]' : 'border-[#E7E3DD] text-[#525C6E] hover:border-[#C43914]'}`}>
          <Folder className="h-4 w-4" />Toutes les ressources<span className="rounded-full bg-white/80 px-2 py-0.5 text-xs">{resources.length}</span>
        </button>
        {folders.map((folder) => (
          <button key={folder.id} type="button" aria-pressed={selectedFolderId === folder.id} onClick={() => props.onSelectFolder(folder.id)} className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${selectedFolderId === folder.id ? 'border-[#C43914] bg-[#FDF2EE] text-[#A82E0E]' : 'border-[#E7E3DD] text-[#525C6E] hover:border-[#C43914]'}`}>
            <Folder className="h-4 w-4" />{folder.nom}<span className="rounded-full bg-[#F3F1ED] px-2 py-0.5 text-xs">{resources.filter((resource) => resource.folderId === folder.id).length}</span>
          </button>
        ))}
      </div>
      {showCreateFolder && (
        <form onSubmit={props.onCreateFolder} className="mt-4 flex flex-col gap-2 border-t border-[#EEEAE5] pt-4 sm:flex-row">
          <label className="sr-only" htmlFor="new-library-folder">Nom du nouveau dossier</label>
          <input id="new-library-folder" required minLength={2} maxLength={50} value={folderName} onChange={(event) => props.onFolderNameChange(event.target.value)} placeholder="Nom du dossier (ex. Histoire)" className="min-w-0 flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#C43914]" />
          <button type="submit" disabled={creatingFolder} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C43914] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#A82E0E] disabled:opacity-60"><FolderPlus className="h-4 w-4" />{creatingFolder ? 'Création…' : 'Ajouter le dossier'}</button>
        </form>
      )}
    </section>
  );
}
