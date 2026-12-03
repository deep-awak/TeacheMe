import { useState } from 'react';
import {
  Download,
  Eye,
  FolderInput,
  FolderOpen,
  FolderPlus,
  MoreVertical,
  Pencil,
  RefreshCw,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LibraryFolder, LibraryResource } from '@/shared';
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
} from '@/components/ui';
import {
  ExplorerFileIcon,
  ExplorerFolderIcon,
  formatExplorerBytes,
  formatExplorerDate,
  getVisibilitySummary,
} from '@/features/library/ExplorerIcons';
import type { ExplorerScope } from '@/features/library/ExplorerSidebarTree';
import type { ExplorerViewMode } from '@/features/library/ExplorerToolbar';
import { cn } from 'cn';

type Props = {
  scope: ExplorerScope;
  viewMode: ExplorerViewMode;
  loading: boolean;
  currentUserId: string;
  currentFolder: LibraryFolder | null;
  childFolders: LibraryFolder[];
  allFolders: LibraryFolder[];
  folderCounts: Record<string, number>;
  resources: LibraryResource[];
  search: string;
  getDownloadUrl: (resourceId: string) => string;
  onOpenFolder: (folderId: string) => void;
  onCreateFolder: () => void;
  onRenameFolder: (folder: LibraryFolder) => void;
  onMoveFolder: (folder: LibraryFolder) => void;
  onDeleteFolder: (folder: LibraryFolder) => void;
  onCreateSubfolderIn: (parentId: string) => void;
  onOpenUpload: () => void;
  onRefresh: () => void;
  onPreviewResource: (resource: LibraryResource) => void;
  onRenameResource: (resource: LibraryResource) => void;
  onMoveResource: (resource: LibraryResource) => void;
  onDropResourceToFolder: (resourceId: string, targetFolderId: string) => void;
  onShareVisibilityResource: (resource: LibraryResource) => void;
  onDeleteResource: (resource: LibraryResource) => void;
};

export function ExplorerGridAndList({
  scope,
  viewMode,
  loading,
  currentUserId,
  currentFolder,
  childFolders,
  allFolders,
  folderCounts,
  resources,
  search,
  getDownloadUrl,
  onOpenFolder,
  onCreateFolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
  onCreateSubfolderIn,
  onOpenUpload,
  onRefresh,
  onPreviewResource,
  onRenameResource,
  onMoveResource,
  onDropResourceToFolder,
  onShareVisibilityResource,
  onDeleteResource,
}: Props) {
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-2xl border border-border bg-card"
          />
        ))}
      </div>
    );
  }

  const countDirectSubfolders = (folderId: string): number =>
    allFolders.filter((candidate) => candidate.parentId === folderId && !candidate.isRoot).length;

  const isEmpty = childFolders.length === 0 && resources.length === 0;

  const renderFolderActionsMenu = (folder: LibraryFolder, asContextMenu: boolean) => {
    const Item = asContextMenu ? ContextMenuItem : DropdownMenuItem;
    const Separator = asContextMenu ? ContextMenuSeparator : DropdownMenuSeparator;
    return (
      <>
        <Item onClick={() => onOpenFolder(folder.id)}>
          <FolderOpen className="h-4 w-4" />
          <span>Ouvrir</span>
        </Item>
        <Item onClick={() => onCreateSubfolderIn(folder.id)}>
          <FolderPlus className="h-4 w-4" />
          <span>Nouveau sous-dossier</span>
        </Item>
        <Separator />
        {!folder.isRoot && (
          <>
            <Item onClick={() => onRenameFolder(folder)}>
              <Pencil className="h-4 w-4" />
              <span>Renommer</span>
            </Item>
            <Item onClick={() => onMoveFolder(folder)}>
              <FolderInput className="h-4 w-4" />
              <span>Déplacer vers…</span>
            </Item>
            <Separator />
            <Item variant="destructive" onClick={() => onDeleteFolder(folder)}>
              <Trash2 className="h-4 w-4" />
              <span>Supprimer</span>
            </Item>
          </>
        )}
      </>
    );
  };

  const renderResourceActionsMenu = (resource: LibraryResource, asContextMenu: boolean) => {
    const Item = asContextMenu ? ContextMenuItem : DropdownMenuItem;
    const Separator = asContextMenu ? ContextMenuSeparator : DropdownMenuSeparator;
    const isOwner = resource.ownerId === currentUserId;

    return (
      <>
        <Item onClick={() => onPreviewResource(resource)}>
          <Eye className="h-4 w-4" />
          <span>Aperçu</span>
        </Item>
        <Item
          onClick={() => {
            const link = document.createElement('a');
            link.href = getDownloadUrl(resource.id);
            link.download = resource.fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();
          }}
        >
          <Download className="h-4 w-4" />
          <span>Télécharger</span>
        </Item>
        {isOwner && (
          <>
            <Separator />
            <Item onClick={() => onRenameResource(resource)}>
              <Pencil className="h-4 w-4" />
              <span>Renommer</span>
            </Item>
            <Item onClick={() => onMoveResource(resource)}>
              <FolderInput className="h-4 w-4" />
              <span>Déplacer vers…</span>
            </Item>
            <Item onClick={() => onShareVisibilityResource(resource)}>
              <Share2 className="h-4 w-4" />
              <span>Visibilité & partage…</span>
            </Item>
            <Separator />
            <Item variant="destructive" onClick={() => onDeleteResource(resource)}>
              <Trash2 className="h-4 w-4" />
              <span>Supprimer</span>
            </Item>
          </>
        )}
      </>
    );
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div className="min-h-80 rounded-2xl border border-border bg-card/70 p-4 sm:p-5" />
        }
      >
        {isEmpty ? (
          <EmptyState
            title={
              search
                ? 'Aucun résultat pour cette recherche'
                : scope === 'owned'
                  ? currentFolder && !currentFolder.isRoot
                    ? `Le dossier « ${currentFolder.nom} » est vide`
                    : 'Votre espace Drive est prêt'
                  : scope === 'shared'
                    ? 'Aucun document partagé avec vous'
                    : scope === 'public'
                      ? 'Aucune ressource publique disponible'
                      : 'Aucune publication à valider'
            }
            message={
              search
                ? 'Essayez avec un autre mot-clé ou videz la barre de recherche.'
                : scope === 'owned'
                  ? 'Faites un clic droit ici pour créer un dossier, ou importez un cours, exercice, livre ou fichier audio.'
                  : scope === 'shared'
                    ? 'Lorsqu’un camarade vous partage un document, il apparaît automatiquement dans cet espace.'
                    : scope === 'public'
                      ? 'Les documents partagés avec toute la plateforme apparaissent ici.'
                      : 'Les ressources en attente de validation apparaîtront ici.'
            }
          />
        ) : (
          <div className="space-y-6">
            {/* Folders Section (Quick Access inspired by Explorer) */}
            {scope === 'owned' && childFolders.length > 0 && (
              <section aria-label="Dossiers">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-foreground">
                    Dossiers ({childFolders.length})
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Clic droit sur un dossier pour renommer, déplacer ou supprimer
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {childFolders.map((folder) => {
                    const fileCount = folderCounts[folder.id] ?? 0;
                    const subfolderCount = countDirectSubfolders(folder.id);
                    const isDragTarget = dragOverFolderId === folder.id;

                    return (
                      <ContextMenu key={folder.id}>
                        <ContextMenuTrigger
                          render={
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => onOpenFolder(folder.id)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  onOpenFolder(folder.id);
                                }
                              }}
                              onDragOver={(event) => {
                                if (event.dataTransfer.types.includes('application/x-teachme-resource')) {
                                  event.preventDefault();
                                  setDragOverFolderId(folder.id);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                              }}
                              onDrop={(event) => {
                                const droppedId = event.dataTransfer.getData('application/x-teachme-resource');
                                setDragOverFolderId(null);
                                if (droppedId) {
                                  event.preventDefault();
                                  onDropResourceToFolder(droppedId, folder.id);
                                }
                              }}
                              className={cn(
                                'group flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-background p-3.5 transition-all hover:border-foreground/20 hover:bg-muted/35',
                                isDragTarget
                                  ? 'border-primary bg-accent/60 ring-2 ring-primary/30'
                                  : 'border-border',
                              )}
                            />
                          }
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <ExplorerFolderIcon folder={folder} size="md" />
                            <div className="min-w-0">
                              <p className="truncate font-display text-sm font-semibold text-foreground">
                                {folder.nom}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
                                {fileCount} {fileCount > 1 ? 'fichiers' : 'fichier'}
                                {subfolderCount > 0
                                  ? ` · ${subfolderCount} ${subfolderCount > 1 ? 'dossiers' : 'dossier'}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div
                            onClick={(event) => event.stopPropagation()}
                            className="shrink-0"
                          >
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Actions pour ${folder.nom}`}
                                    className="opacity-70 transition-opacity group-hover:opacity-100"
                                  />
                                }
                              >
                                <MoreVertical className="h-4 w-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {renderFolderActionsMenu(folder, false)}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </ContextMenuTrigger>

                        <ContextMenuContent>
                          {renderFolderActionsMenu(folder, true)}
                        </ContextMenuContent>
                      </ContextMenu>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Files Section */}
            {resources.length > 0 && (
              <section aria-label="Fichiers">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-foreground">
                    Fichiers ({resources.length})
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Double-clic pour ouvrir · Clic droit pour gérer
                  </span>
                </div>

                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {resources.map((resource) => {
                      const vis = getVisibilitySummary(
                        resource.visibility,
                        resource.sharedWithIds.length,
                      );
                      const VisIcon = vis.Icon;
                      const isOwner = resource.ownerId === currentUserId;

                      return (
                        <ContextMenu key={resource.id}>
                          <ContextMenuTrigger
                            render={
                              <div
                                draggable={isOwner}
                                onDragStart={(event) => {
                                  if (!isOwner) return;
                                  event.dataTransfer.setData(
                                    'application/x-teachme-resource',
                                    resource.id,
                                  );
                                }}
                                onDoubleClick={() => onPreviewResource(resource)}
                                className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 transition-colors hover:border-foreground/20 hover:bg-muted/25"
                              />
                            }
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <ExplorerFileIcon type={resource.type} />
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onPreviewResource(resource)}
                                    className="block max-w-full truncate text-left font-display text-sm font-semibold text-foreground hover:text-primary"
                                  >
                                    {resource.titre}
                                  </button>
                                  <p className="truncate text-xs text-muted-foreground">
                                    {resource.fileName}
                                  </p>
                                </div>
                              </div>

                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      aria-label={`Actions pour ${resource.titre}`}
                                      className="shrink-0 opacity-70 transition-opacity group-hover:opacity-100"
                                    />
                                  }
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {renderResourceActionsMenu(resource, false)}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                              <span className="truncate">
                                {resource.matiere} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {formatExplorerBytes(resource.sizeBytes)}
                                </span>
                                {!isOwner ? ` · ${resource.ownerNom}` : ''}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-1 text-foreground/80">
                                <VisIcon className="h-3.5 w-3.5" />
                                <span>{vis.label}</span>
                              </span>
                            </div>
                          </ContextMenuTrigger>

                          <ContextMenuContent>
                            {renderResourceActionsMenu(resource, true)}
                          </ContextMenuContent>
                        </ContextMenu>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5">Nom</th>
                          <th className="px-3 py-2.5">Matière</th>
                          <th className="px-3 py-2.5">Visibilité</th>
                          <th className="px-3 py-2.5 text-right">Taille</th>
                          <th className="px-3 py-2.5 text-right">Ajouté le</th>
                          <th className="px-3 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {resources.map((resource) => {
                          const vis = getVisibilitySummary(
                            resource.visibility,
                            resource.sharedWithIds.length,
                          );
                          const VisIcon = vis.Icon;
                          const isOwner = resource.ownerId === currentUserId;

                          return (
                            <ContextMenu key={resource.id}>
                              <ContextMenuTrigger
                                render={
                                  <tr
                                    draggable={isOwner}
                                    onDragStart={(event) => {
                                      if (!isOwner) return;
                                      event.dataTransfer.setData(
                                        'application/x-teachme-resource',
                                        resource.id,
                                      );
                                    }}
                                    onDoubleClick={() => onPreviewResource(resource)}
                                    className="transition-colors hover:bg-muted/35"
                                  />
                                }
                              >
                                <td className="px-4 py-2.5">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <ExplorerFileIcon type={resource.type} />
                                    <div className="min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => onPreviewResource(resource)}
                                        className="block max-w-xs truncate text-left font-medium text-foreground hover:text-primary"
                                      >
                                        {resource.titre}
                                      </button>
                                      <span className="block max-w-xs truncate text-xs text-muted-foreground">
                                        {resource.fileName}
                                        {!isOwner ? ` · Par ${resource.ownerNom}` : ''}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                                  {resource.matiere}
                                </td>
                                <td className="px-3 py-2.5 text-xs text-foreground/85 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1.5">
                                    <VisIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span>{vis.label}</span>
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                                  {formatExplorerBytes(resource.sizeBytes)}
                                </td>
                                <td className="px-3 py-2.5 text-right text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                                  {formatExplorerDate(resource.createdAt)}
                                </td>
                                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger
                                      render={
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon-sm"
                                          aria-label={`Actions pour ${resource.titre}`}
                                        />
                                      }
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      {renderResourceActionsMenu(resource, false)}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </td>
                              </ContextMenuTrigger>

                              <ContextMenuContent>
                                {renderResourceActionsMenu(resource, true)}
                              </ContextMenuContent>
                            </ContextMenu>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </ContextMenuTrigger>

      {/* Canvas empty-space right-click context menu */}
      <ContextMenuContent>
        {scope === 'owned' && (
          <>
            <ContextMenuItem onClick={onCreateFolder}>
              <FolderPlus className="h-4 w-4" />
              <span>Nouveau dossier</span>
            </ContextMenuItem>
            <ContextMenuItem onClick={onOpenUpload}>
              <Upload className="h-4 w-4" />
              <span>Importer un fichier</span>
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}
        <ContextMenuItem onClick={onRefresh}>
          <RefreshCw className="h-4 w-4" />
          <span>Actualiser</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
