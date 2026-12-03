import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Globe,
  HardDrive,
  ShieldCheck,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';
import type { LibraryFolder } from '@/shared';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui';
import { ExplorerFolderIcon } from '@/features/library/ExplorerIcons';
import { cn } from 'cn';

export type ExplorerScope = 'owned' | 'shared' | 'public' | 'moderation';

type Props = {
  scope: ExplorerScope;
  rootFolderId: string | null;
  currentFolderId: string | null;
  folders: LibraryFolder[];
  folderCounts: Record<string, number>;
  counts: { owned: number; sharedWithMe: number; publicPlatform: number };
  onSelectScope: (scope: ExplorerScope) => void;
  onNavigateFolder: (folderId: string) => void;
  onCreateSubfolder: (parentId: string) => void;
  onRenameFolder: (folder: LibraryFolder) => void;
  onMoveFolder: (folder: LibraryFolder) => void;
  onDeleteFolder: (folder: LibraryFolder) => void;
};

export function ExplorerSidebarTree({
  scope,
  rootFolderId,
  currentFolderId,
  folders,
  folderCounts,
  counts,
  onSelectScope,
  onNavigateFolder,
  onCreateSubfolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
}: Props) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const childrenMap = new Map<string, LibraryFolder[]>();
  for (const folder of folders) {
    if (folder.isRoot) continue;
    const key = folder.parentId ?? rootFolderId ?? '__root__';
    const existing = childrenMap.get(key) ?? [];
    existing.push(folder);
    childrenMap.set(key, existing);
  }
  for (const list of childrenMap.values()) {
    list.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.nom.localeCompare(b.nom, 'fr');
    });
  }

  const toggleExpand = (folderId: string) => {
    setExpandedIds((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const renderBranch = (parentId: string, depth: number) => {
    const children = childrenMap.get(parentId) ?? [];
    if (children.length === 0) return null;

    return (
      <div className="space-y-0.5">
        {children.map((folder) => {
          const grandChildren = childrenMap.get(folder.id) ?? [];
          const hasChildren = grandChildren.length > 0;
          const isExpanded = expandedIds[folder.id] ?? depth === 0;
          const active = scope === 'owned' && currentFolderId === folder.id;
          const fileCount = folderCounts[folder.id] ?? 0;

          return (
            <div key={folder.id}>
              <ContextMenu>
                <ContextMenuTrigger
                  render={
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onNavigateFolder(folder.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onNavigateFolder(folder.id);
                        }
                      }}
                      style={{ paddingLeft: `${depth * 14 + 8}px` }}
                      className={cn(
                        'group flex cursor-pointer items-center gap-1.5 rounded-lg py-1.5 pr-2 text-sm transition-colors',
                        active
                          ? 'bg-accent font-medium text-accent-foreground'
                          : 'text-foreground/85 hover:bg-muted/70',
                      )}
                    />
                  }
                >
                  {hasChildren ? (
                    <button
                      type="button"
                      aria-label={isExpanded ? 'Replier' : 'Déplier'}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleExpand(folder.id);
                      }}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-background"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ) : (
                    <span className="w-5 shrink-0" aria-hidden="true" />
                  )}
                  <ExplorerFolderIcon folder={folder} size="sm" />
                  <span className="min-w-0 flex-1 truncate">{folder.nom}</span>
                  {fileCount > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {fileCount}
                    </span>
                  )}
                </ContextMenuTrigger>

                <ContextMenuContent>
                  <ContextMenuItem onClick={() => onNavigateFolder(folder.id)}>
                    <FolderOpen className="h-4 w-4" />
                    <span>Ouvrir</span>
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onCreateSubfolder(folder.id)}>
                    <FolderPlus className="h-4 w-4" />
                    <span>Nouveau sous-dossier</span>
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem onClick={() => onRenameFolder(folder)}>
                    <Pencil className="h-4 w-4" />
                    <span>Renommer</span>
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onMoveFolder(folder)}>
                    <FolderInput className="h-4 w-4" />
                    <span>Déplacer vers…</span>
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem variant="destructive" onClick={() => onDeleteFolder(folder)}>
                    <Trash2 className="h-4 w-4" />
                    <span>Supprimer</span>
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>

              {hasChildren && isExpanded && renderBranch(folder.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <aside
      aria-label="Navigation de l’explorateur Drive"
      className="w-full shrink-0 rounded-2xl border border-border bg-card p-3 lg:w-64"
    >
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectScope('owned');
            if (rootFolderId) onNavigateFolder(rootFolderId);
          }}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
            scope === 'owned' && (!currentFolderId || currentFolderId === rootFolderId)
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted/70',
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <HardDrive className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">Mon espace Drive</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {counts.owned}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectScope('shared')}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
            scope === 'shared'
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted/70',
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-sky-600" />
            <span className="truncate">Partagés avec moi</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {counts.sharedWithMe}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectScope('public')}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
            scope === 'public'
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted/70',
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Globe className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">Publics TeachMe</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {counts.publicPlatform}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectScope('moderation')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
            scope === 'moderation'
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted/70',
          )}
        >
          <ShieldCheck className="h-4 w-4 text-amber-600" />
          <span className="truncate">Publications à valider</span>
        </button>
      </div>

      {rootFolderId && (
        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-muted-foreground">Arborescence</span>
            <button
              type="button"
              onClick={() => onCreateSubfolder(currentFolderId ?? rootFolderId)}
              title="Nouveau dossier"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>
          {renderBranch(rootFolderId, 0)}
        </div>
      )}
    </aside>
  );
}
