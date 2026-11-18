import { Download, FileText, FolderLock, Share2, Trash2 } from 'lucide-react';
import type { LibraryFolder, LibraryResource } from '@teachme/shared';

type Props = {
  resources: LibraryResource[];
  folders: LibraryFolder[];
  tab: 'owned' | 'shared';
  selectedFolderId: string | null;
  loading: boolean;
  movingResourceId: string | null;
  getDownloadUrl: (resourceId: string) => string;
  onMove: (resourceId: string, folderId: string) => void;
  onShare: (resourceId: string) => void;
  onDelete: (resourceId: string) => void;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function LibraryResources({
  resources, folders, tab, selectedFolderId, loading, movingResourceId,
  getDownloadUrl, onMove, onShare, onDelete,
}: Props) {
  if (loading) return <div className="h-44 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />;
  if (resources.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
        <FolderLock className="h-8 w-8 text-[#788296] mx-auto" />
        <p className="font-display font-semibold text-[#1E2430]">
          {tab === 'owned' ? selectedFolderId ? 'Ce dossier est vide' : 'Votre bibliothèque est vide' : 'Aucun document partagé avec vous'}
        </p>
        <p className="text-sm text-[#525C6E]">
          {tab === 'owned' && selectedFolderId
            ? 'Déposez une ressource directement dans ce dossier ou déplacez-y un fichier existant.'
            : tab === 'owned'
              ? 'Déposez vos fiches PDF, présentations ou notes pour les retrouver facilement.'
              : 'Lorsqu’un camarade vous partage une ressource par votre identifiant, elle apparaît ici.'}
        </p>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
      {resources.map((resource) => (
        <div key={resource.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-10 w-10 rounded-lg bg-[#F3F1ED] text-[#A82E0E] flex items-center justify-center shrink-0"><FileText className="h-5 w-5" /></div>
            <div className="min-w-0">
              <p className="text-xs text-[#525C6E]">{resource.matiere} · {resource.type} · <span className="font-mono tabular-nums">{formatBytes(resource.sizeBytes)}</span>{tab === 'shared' ? ` · Partagé par ${resource.ownerNom}` : ''}</p>
              <h4 className="font-display font-semibold text-base text-[#1E2430] truncate">{resource.titre}</h4>
              <p className="text-xs text-[#788296] truncate">{resource.fileName}{resource.sharedWithIdentifiants.length > 0 ? ` · Partagé avec : ${resource.sharedWithIdentifiants.join(', ')}` : ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {tab === 'owned' && <label className="sr-only" htmlFor={`resource-folder-${resource.id}`}>Dossier de {resource.titre}</label>}
            {tab === 'owned' && (
              <select id={`resource-folder-${resource.id}`} value={resource.folderId ?? ''} disabled={movingResourceId === resource.id} onChange={(event) => onMove(resource.id, event.target.value)} className="max-w-36 rounded-lg border border-[#E7E3DD] bg-white px-2.5 py-2 text-xs text-[#525C6E] disabled:opacity-60">
                <option value="">Sans dossier</option>
                {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nom}</option>)}
              </select>
            )}
            <a href={getDownloadUrl(resource.id)} download={resource.fileName} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#F3F1ED] text-xs font-medium text-[#1E2430] whitespace-nowrap"><Download className="h-3.5 w-3.5" /><span>Télécharger</span></a>
            {tab === 'owned' && (
              <>
                <button type="button" onClick={() => onShare(resource.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E3DD] hover:border-[#C43914] hover:text-[#C43914] text-xs font-medium text-[#1E2430] whitespace-nowrap"><Share2 className="h-3.5 w-3.5" /><span>Partager</span></button>
                <button type="button" onClick={() => onDelete(resource.id)} aria-label="Supprimer la ressource" className="p-2 rounded-lg border border-[#E7E3DD] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-[#525C6E]"><Trash2 className="h-3.5 w-3.5" /></button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
