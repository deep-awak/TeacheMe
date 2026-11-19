import { Download, FileText, Share2, Trash2 } from 'lucide-react';
import type { LibraryFolder, LibraryResource } from '@teachme/shared';
import { Button, buttonVariants, Card, EmptyState, NativeSelect } from '@/components/ui';
import { cn } from 'cn';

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
  resources,
  folders,
  tab,
  selectedFolderId,
  loading,
  movingResourceId,
  getDownloadUrl,
  onMove,
  onShare,
  onDelete,
}: Props) {
  if (loading) return <div className="h-44 animate-pulse rounded-2xl border border-border bg-card" />;
  if (resources.length === 0) {
    return (
      <EmptyState
        title={
          tab === 'owned'
            ? selectedFolderId
              ? 'Ce dossier est vide'
              : 'Votre bibliothèque est vide'
            : 'Aucun document partagé avec vous'
        }
        message={
          tab === 'owned' && selectedFolderId
            ? 'Déposez une ressource directement dans ce dossier ou déplacez-y un fichier existant.'
            : tab === 'owned'
              ? 'Déposez vos fiches PDF, présentations ou notes pour les retrouver facilement.'
              : 'Lorsqu’un camarade vous partage une ressource par votre identifiant, elle apparaît ici.'
        }
      />
    );
  }

  return (
    <Card className="divide-y divide-border py-0">
      {resources.map((resource) => (
        <div
          key={resource.id}
          className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-accent-foreground">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {resource.matiere} · {resource.type} ·{' '}
                <span className="font-mono tabular-nums">{formatBytes(resource.sizeBytes)}</span>
                {tab === 'shared' ? ` · Partagé par ${resource.ownerNom}` : ''}
              </p>
              <h4 className="truncate font-display text-base font-semibold text-foreground">
                {resource.titre}
              </h4>
              <p className="truncate text-xs text-muted-foreground">
                {resource.fileName}
                {resource.sharedWithIdentifiants.length > 0
                  ? ` · Partagé avec : ${resource.sharedWithIdentifiants.join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {tab === 'owned' && (
              <>
                <label className="sr-only" htmlFor={`resource-folder-${resource.id}`}>
                  Dossier de {resource.titre}
                </label>
                <NativeSelect
                  id={`resource-folder-${resource.id}`}
                  value={resource.folderId ?? ''}
                  disabled={movingResourceId === resource.id}
                  onChange={(event) => onMove(resource.id, event.target.value)}
                  className="h-8 max-w-36 rounded-lg bg-card px-2.5 py-1 text-xs"
                >
                  <option value="">Sans dossier</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.nom}
                    </option>
                  ))}
                </NativeSelect>
              </>
            )}

            <a
              href={getDownloadUrl(resource.id)}
              download={resource.fileName}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Télécharger</span>
            </a>

            {tab === 'owned' && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => onShare(resource.id)}>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Partager</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => onDelete(resource.id)}
                  aria-label="Supprimer la ressource"
                  className="text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}
