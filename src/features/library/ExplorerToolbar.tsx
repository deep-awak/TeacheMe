import {
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  FolderPlus,
  LayoutGrid,
  List,
  Search,
  Upload,
} from 'lucide-react';
import type { LibraryFolder } from '@/shared';
import { Button, Input } from '@/components/ui';
import type { ExplorerScope } from '@/features/library/ExplorerSidebarTree';
import { cn } from 'cn';

export type ExplorerViewMode = 'grid' | 'list';

type Props = {
  scope: ExplorerScope;
  breadcrumbs: LibraryFolder[];
  canGoBack: boolean;
  canGoUp: boolean;
  search: string;
  viewMode: ExplorerViewMode;
  onGoBack: () => void;
  onGoUp: () => void;
  onNavigateFolder: (folderId: string) => void;
  onSearchChange: (value: string) => void;
  onViewModeChange: (mode: ExplorerViewMode) => void;
  onCreateFolder: () => void;
  onOpenUpload: () => void;
};

export function ExplorerToolbar({
  scope,
  breadcrumbs,
  canGoBack,
  canGoUp,
  search,
  viewMode,
  onGoBack,
  onGoUp,
  onNavigateFolder,
  onSearchChange,
  onViewModeChange,
  onCreateFolder,
  onOpenUpload,
}: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Back / Up + Interactive Breadcrumbs */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onGoBack}
            disabled={!canGoBack || scope !== 'owned'}
            aria-label="Précédent"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onGoUp}
            disabled={!canGoUp || scope !== 'owned'}
            aria-label="Dossier parent"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>

          <nav
            aria-label="Chemin du dossier"
            className="ml-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm"
          >
            {scope === 'shared' && (
              <span className="font-medium text-foreground whitespace-nowrap">
                Partagés avec moi
              </span>
            )}
            {scope === 'public' && (
              <span className="font-medium text-foreground whitespace-nowrap">
                Ressources publiques TeachMe
              </span>
            )}
            {scope === 'moderation' && (
              <span className="font-medium text-foreground whitespace-nowrap">
                Publications à valider
              </span>
            )}
            {scope === 'owned' &&
              breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                const label = crumb.isRoot ? 'Mon espace Drive' : crumb.nom;
                return (
                  <div key={crumb.id} className="flex items-center gap-1 shrink-0">
                    {index > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigateFolder(crumb.id)}
                      className={cn(
                        'rounded px-1.5 py-0.5 text-sm transition-colors whitespace-nowrap',
                        isLast
                          ? 'font-semibold text-foreground'
                          : 'text-muted-foreground hover:bg-background hover:text-foreground',
                      )}
                    >
                      {label}
                    </button>
                  </div>
                );
              })}
          </nav>
        </div>

        {/* View Toggle & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Mode d’affichage"
            className="flex items-center rounded-lg border border-border bg-muted/50 p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                viewMode === 'grid'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grille</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              className={cn(
                'flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" />
              <span>Liste</span>
            </button>
          </div>

          {scope === 'owned' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCreateFolder}
              className="whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Nouveau dossier</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={onOpenUpload}
            className="whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4" />
            <span>Importer</span>
          </Button>
        </div>
      </div>

      {/* Live Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Rechercher par titre, nom de fichier ou matière…"
          aria-label="Rechercher dans la bibliothèque"
          className="pl-9"
        />
      </div>
    </div>
  );
}
