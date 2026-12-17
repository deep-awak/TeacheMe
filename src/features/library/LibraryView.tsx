import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateLibraryFolderSchema,
  UpdateLibraryFolderSchema,
  UpdateLibraryResourceSchema,
  type LibraryFolder,
  type LibraryResource,
  type ResourceVisibility,
} from '@/shared';
import {
  Button,
  FeedbackAlert,
  LoadMoreButton,
  PageHeader,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import {
  ExplorerDeleteDialog,
  ExplorerFolderDialog,
  ExplorerMoveDialog,
  ExplorerPreviewDialog,
  ExplorerRenameFileDialog,
  ExplorerUploadDialog,
  ExplorerVisibilityDialog,
} from '@/features/library/ExplorerDialogs';
import { ExplorerGridAndList } from '@/features/library/ExplorerGridAndList';
import {
  ExplorerSidebarTree,
  type ExplorerScope,
} from '@/features/library/ExplorerSidebarTree';
import {
  ExplorerToolbar,
  type ExplorerViewMode,
} from '@/features/library/ExplorerToolbar';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';

type FolderDialogState =
  | { open: true; mode: 'create'; parentId: string | null }
  | { open: true; mode: 'rename'; folder: LibraryFolder }
  | null;

type MoveTarget =
  | { kind: 'folder'; folder: LibraryFolder }
  | { kind: 'resource'; resource: LibraryResource }
  | null;

type DeleteTarget =
  | { kind: 'folder'; folder: LibraryFolder }
  | { kind: 'resource'; resource: LibraryResource }
  | null;

export function LibraryView() {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();

  const [scope, setScope] = useState<ExplorerScope>('owned');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [viewMode, setViewMode] = useState<ExplorerViewMode>('grid');
  const [search, setSearch] = useState('');

  // Dialog & action states
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [folderDialog, setFolderDialog] = useState<FolderDialogState>(null);
  const [savingFolder, setSavingFolder] = useState(false);
  const [renameResource, setRenameResource] = useState<LibraryResource | null>(null);
  const [renamingFile, setRenamingFile] = useState(false);
  const [moveTarget, setMoveTarget] = useState<MoveTarget>(null);
  const [moving, setMoving] = useState(false);
  const [visibilityResource, setVisibilityResource] = useState<LibraryResource | null>(null);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);
  const [previewResource, setPreviewResource] = useState<LibraryResource | null>(null);

  const trimmedSearch = search.trim();
  const queryFolderId =
    scope === 'owned' && !trimmedSearch && currentFolderId ? currentFolderId : undefined;

  const libraryQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(
      user?.id ?? '',
      'library',
      scope,
      queryFolderId ?? '',
      trimmedSearch,
    ),
    queryFn: ({ pageParam }) =>
      http.listLibrary({
        scope,
        ...(queryFolderId ? { folderId: queryFolderId } : {}),
        ...(trimmedSearch ? { search: trimmedSearch } : {}),
        cursor: pageParam,
        limit: 30,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.resources.hasMore ? lastPage.resources.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
  });

  const firstPage = libraryQuery.data?.pages[0];
  const rootFolderId = firstPage?.rootFolderId ?? null;
  const folders = useMemo(() => firstPage?.folders ?? [], [firstPage?.folders]);
  const folderCounts = firstPage?.folderCounts ?? {};
  const counts = firstPage?.counts ?? {
    owned: 0,
    sharedWithMe: 0,
    publicPlatform: 0,
  };
  const resources = useMemo(
    () => (libraryQuery.data?.pages ?? []).flatMap((page) => page.resources.items),
    [libraryQuery.data?.pages],
  );

  // Sync currentFolderId with rootFolderId once loaded (or recover if deleted)
  useEffect(() => {
    if (!rootFolderId) return;
    if (!currentFolderId) {
      setCurrentFolderId(rootFolderId);
      setHistory([rootFolderId]);
      setHistoryIndex(0);
      return;
    }
    if (folders.length > 0 && !folders.some((folder) => folder.id === currentFolderId)) {
      setCurrentFolderId(rootFolderId);
      setHistory([rootFolderId]);
      setHistoryIndex(0);
    }
  }, [rootFolderId, currentFolderId, folders]);

  const folderById = useMemo(() => {
    const map = new Map<string, LibraryFolder>();
    for (const folder of folders) {
      map.set(folder.id, folder);
    }
    return map;
  }, [folders]);

  const activeFolderId = currentFolderId ?? rootFolderId;
  const currentFolder = activeFolderId ? (folderById.get(activeFolderId) ?? null) : null;

  const breadcrumbs = useMemo(() => {
    if (!activeFolderId) return [] as LibraryFolder[];
    const chain: LibraryFolder[] = [];
    const seen = new Set<string>();
    let cursor: LibraryFolder | undefined = folderById.get(activeFolderId);
    while (cursor && !seen.has(cursor.id)) {
      seen.add(cursor.id);
      chain.unshift(cursor);
      cursor = cursor.parentId ? folderById.get(cursor.parentId) : undefined;
    }
    return chain;
  }, [activeFolderId, folderById]);

  const childFolders = useMemo(() => {
    if (scope !== 'owned') return [] as LibraryFolder[];
    const lowerSearch = trimmedSearch.toLocaleLowerCase('fr');
    const filtered = folders.filter((folder) => {
      if (folder.isRoot) return false;
      if (lowerSearch) {
        return folder.nom.toLocaleLowerCase('fr').includes(lowerSearch);
      }
      return (folder.parentId ?? rootFolderId) === activeFolderId;
    });
    return filtered.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.nom.localeCompare(b.nom, 'fr');
    });
  }, [scope, folders, trimmedSearch, rootFolderId, activeFolderId]);

  const invalidateLibrary = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.privateData(user?.id ?? '', 'library'),
    });
  };

  const navigateToFolder = (folderId: string) => {
    setScope('owned');
    if (folderId === currentFolderId) return;
    setCurrentFolderId(folderId);
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, folderId];
    });
    setHistoryIndex((prev) => prev + 1);
  };

  const handleGoBack = () => {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    const targetId = history[nextIndex];
    if (!targetId) return;
    setHistoryIndex(nextIndex);
    setCurrentFolderId(targetId);
  };

  const handleGoUp = () => {
    if (!currentFolder?.parentId) return;
    navigateToFolder(currentFolder.parentId);
  };

  const handleUploadSubmit = async (formData: FormData) => {
    setUploading(true);
    setUploadProgress(5);
    try {
      await http.uploadResourceWithProgress(formData, (percent) => setUploadProgress(percent));
      setUploadOpen(false);
      notify('Ressource ajoutée à votre espace Drive.', 'success');
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Envoi impossible.', 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFolderDialogSubmit = async (name: string) => {
    if (!folderDialog) return;
    if (folderDialog.mode === 'create') {
      const parsed = CreateLibraryFolderSchema.safeParse({
        nom: name,
        parentId: folderDialog.parentId ?? activeFolderId ?? undefined,
      });
      if (!parsed.success) {
        notify(parsed.error.issues[0]?.message ?? 'Nom de dossier invalide.', 'error');
        return;
      }
      setSavingFolder(true);
      try {
        const { folder } = await http.createLibraryFolder(parsed.data);
        setFolderDialog(null);
        notify(`Dossier « ${folder.nom} » créé.`, 'success');
        await invalidateLibrary();
      } catch (error) {
        notify(error instanceof HttpApiError ? error.message : 'Création impossible.', 'error');
      } finally {
        setSavingFolder(false);
      }
      return;
    }

    const parsed = UpdateLibraryFolderSchema.safeParse({ nom: name });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Nom de dossier invalide.', 'error');
      return;
    }
    setSavingFolder(true);
    try {
      const { folder } = await http.updateLibraryFolder(folderDialog.folder.id, parsed.data);
      setFolderDialog(null);
      notify(`Dossier renommé en « ${folder.nom} ».`, 'success');
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Renommage impossible.', 'error');
    } finally {
      setSavingFolder(false);
    }
  };

  const handleRenameResourceSubmit = async (titre: string, fileName: string) => {
    if (!renameResource) return;
    const parsed = UpdateLibraryResourceSchema.safeParse({ titre, fileName });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Informations invalides.', 'error');
      return;
    }
    setRenamingFile(true);
    try {
      await http.updateResource(renameResource.id, parsed.data);
      setRenameResource(null);
      notify('Ressource renommée.', 'success');
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Renommage impossible.', 'error');
    } finally {
      setRenamingFile(false);
    }
  };

  const handleMoveSubmit = async (destinationFolderId: string) => {
    if (!moveTarget) return;
    setMoving(true);
    try {
      if (moveTarget.kind === 'folder') {
        await http.updateLibraryFolder(moveTarget.folder.id, { parentId: destinationFolderId });
        notify(`Dossier « ${moveTarget.folder.nom} » déplacé.`, 'success');
      } else {
        await http.updateResource(moveTarget.resource.id, { folderId: destinationFolderId });
        notify(`Fichier « ${moveTarget.resource.titre} » déplacé.`, 'success');
      }
      setMoveTarget(null);
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Déplacement impossible.', 'error');
    } finally {
      setMoving(false);
    }
  };

  const handleDropResourceToFolder = async (resourceId: string, targetFolderId: string) => {
    try {
      await http.updateResource(resourceId, { folderId: targetFolderId });
      const targetName = folderById.get(targetFolderId)?.nom ?? 'dossier';
      notify(`Fichier déplacé vers « ${targetName} ».`, 'success');
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Déplacement impossible.', 'error');
    }
  };

  const handleSaveVisibility = async (
    visibility: ResourceVisibility,
    sharedWithIdentifiants: string[],
  ) => {
    if (!visibilityResource) return;
    setSavingVisibility(true);
    try {
      await http.updateResourceVisibility(visibilityResource.id, {
        visibility,
        sharedWithIdentifiants: visibility === 'SHARED_WITH_USERS' ? sharedWithIdentifiants : [],
      });
      setVisibilityResource(null);
      notify('Droits de visibilité mis à jour.', 'success');
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Mise à jour impossible.', 'error');
    } finally {
      setSavingVisibility(false);
    }
  };

  const handleModerate = async (resource: LibraryResource, decision: 'APPROVE' | 'REJECT') => {
    try {
      await http.moderateLibraryResource(resource.id, decision);
      notify(
        decision === 'APPROVE' ? 'Publication approuvée.' : 'Publication refusée.',
        decision === 'APPROVE' ? 'success' : 'info',
      );
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Modération impossible.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'folder') {
        const deletedId = deleteTarget.folder.id;
        const fallbackParent = deleteTarget.folder.parentId ?? rootFolderId;
        await http.deleteLibraryFolder(deletedId);
        if (currentFolderId === deletedId && fallbackParent) {
          setCurrentFolderId(fallbackParent);
        }
        notify(`Dossier « ${deleteTarget.folder.nom} » supprimé.`, 'info');
      } else {
        await http.deleteResource(deleteTarget.resource.id);
        if (previewResource?.id === deleteTarget.resource.id) {
          setPreviewResource(null);
        }
        notify(`Fichier « ${deleteTarget.resource.titre} » supprimé.`, 'info');
      }
      setDeleteTarget(null);
      await invalidateLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Suppression impossible.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-none space-y-5 overflow-x-hidden">
      <PageHeader
        title="Bibliothèque Drive"
        description="Organisez vos cours, exercices, livres et audios dans votre espace personnel sécurisé."
      />

      {libraryQuery.error && (
        <FeedbackAlert tone="error">
          {libraryQuery.error instanceof HttpApiError
            ? libraryQuery.error.message
            : 'Erreur de chargement de votre bibliothèque.'}
        </FeedbackAlert>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <ExplorerSidebarTree
          scope={scope}
          rootFolderId={rootFolderId}
          currentFolderId={activeFolderId}
          folders={folders}
          folderCounts={folderCounts}
          counts={counts}
          onSelectScope={(nextScope) => {
            setScope(nextScope);
            if (nextScope === 'owned' && rootFolderId && !currentFolderId) {
              setCurrentFolderId(rootFolderId);
            }
          }}
          onNavigateFolder={navigateToFolder}
          onCreateSubfolder={(parentId) =>
            setFolderDialog({ open: true, mode: 'create', parentId })
          }
          onRenameFolder={(folder) =>
            setFolderDialog({ open: true, mode: 'rename', folder })
          }
          onMoveFolder={(folder) => setMoveTarget({ kind: 'folder', folder })}
          onDeleteFolder={(folder) => setDeleteTarget({ kind: 'folder', folder })}
        />

        <div className="min-w-0 flex-1 space-y-4">
          <ExplorerToolbar
            scope={scope}
            breadcrumbs={breadcrumbs}
            canGoBack={historyIndex > 0}
            canGoUp={Boolean(currentFolder?.parentId)}
            search={search}
            viewMode={viewMode}
            onGoBack={handleGoBack}
            onGoUp={handleGoUp}
            onNavigateFolder={navigateToFolder}
            onSearchChange={setSearch}
            onViewModeChange={setViewMode}
            onCreateFolder={() =>
              setFolderDialog({ open: true, mode: 'create', parentId: activeFolderId })
            }
            onOpenUpload={() => setUploadOpen(true)}
          />

          <ExplorerGridAndList
            scope={scope}
            viewMode={viewMode}
            loading={libraryQuery.isPending}
            currentUserId={user?.id ?? ''}
            currentFolder={currentFolder}
            childFolders={childFolders}
            allFolders={folders}
            folderCounts={folderCounts}
            resources={resources}
            search={trimmedSearch}
            getDownloadUrl={http.getDownloadUrl}
            onOpenFolder={navigateToFolder}
            onCreateFolder={() =>
              setFolderDialog({ open: true, mode: 'create', parentId: activeFolderId })
            }
            onRenameFolder={(folder) =>
              setFolderDialog({ open: true, mode: 'rename', folder })
            }
            onMoveFolder={(folder) => setMoveTarget({ kind: 'folder', folder })}
            onDeleteFolder={(folder) => setDeleteTarget({ kind: 'folder', folder })}
            onCreateSubfolderIn={(parentId) =>
              setFolderDialog({ open: true, mode: 'create', parentId })
            }
            onOpenUpload={() => setUploadOpen(true)}
            onRefresh={() => void invalidateLibrary()}
            onPreviewResource={setPreviewResource}
            onRenameResource={setRenameResource}
            onMoveResource={(resource) => setMoveTarget({ kind: 'resource', resource })}
            onDropResourceToFolder={(resourceId, targetFolderId) =>
              void handleDropResourceToFolder(resourceId, targetFolderId)
            }
            onShareVisibilityResource={setVisibilityResource}
            onDeleteResource={(resource) => setDeleteTarget({ kind: 'resource', resource })}
          />

          {scope === 'moderation' && resources.length > 0 && (
            <section aria-label="Décisions de modération" className="space-y-2">
              {resources.map((resource) => (
                <article
                  key={resource.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{resource.titre}</p>
                    <p className="text-sm text-muted-foreground">
                      {resource.matiere} · {resource.fileName} · proposé par {resource.ownerNom} ·{' '}
                      {resource.publicationScope === 'GROUP'
                        ? 'groupe'
                        : resource.publicationScope === 'CLASS' ? 'classe' : 'plateforme'}
                    </p>
                    <button
                      type="button"
                      className="mt-1 text-sm font-medium text-primary underline"
                      onClick={() => setPreviewResource(resource)}
                    >
                      Consulter la ressource
                    </button>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button type="button" variant="outline" className="h-auto py-3 px-6 rounded-xl" onClick={() => void handleModerate(resource, 'REJECT')}>
                      Refuser
                    </Button>
                    <Button type="button" className="h-auto py-3 px-6 rounded-xl" onClick={() => void handleModerate(resource, 'APPROVE')}>
                      Approuver
                    </Button>
                  </div>
                </article>
              ))}
            </section>
          )}

          <LoadMoreButton
            hasNextPage={libraryQuery.hasNextPage}
            isFetching={libraryQuery.isFetchingNextPage}
            onLoadMore={() => void libraryQuery.fetchNextPage()}
            label="Charger plus de fichiers"
          />
        </div>
      </div>

      {/* Dialogs */}
      <ExplorerUploadDialog
        open={uploadOpen}
        folders={folders}
        rootFolderId={rootFolderId}
        defaultFolderId={activeFolderId}
        http={http}
        uploading={uploading}
        uploadProgress={uploadProgress}
        onOpenChange={setUploadOpen}
        onSubmit={handleUploadSubmit}
      />

      <ExplorerFolderDialog
        open={Boolean(folderDialog)}
        mode={folderDialog?.mode ?? 'create'}
        initialName={folderDialog?.mode === 'rename' ? folderDialog.folder.nom : ''}
        saving={savingFolder}
        onOpenChange={(open) => {
          if (!open) setFolderDialog(null);
        }}
        onSubmit={handleFolderDialogSubmit}
      />

      <ExplorerRenameFileDialog
        resource={renameResource}
        saving={renamingFile}
        onClose={() => setRenameResource(null)}
        onSubmit={handleRenameResourceSubmit}
      />

      <ExplorerMoveDialog
        target={moveTarget}
        folders={folders}
        rootFolderId={rootFolderId}
        saving={moving}
        onClose={() => setMoveTarget(null)}
        onSubmit={handleMoveSubmit}
      />

      <ExplorerVisibilityDialog
        resource={visibilityResource}
        http={http}
        saving={savingVisibility}
        onClose={() => setVisibilityResource(null)}
        onSave={handleSaveVisibility}
      />

      <ExplorerDeleteDialog
        target={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ExplorerPreviewDialog
        resource={previewResource}
        previewUrl={previewResource ? http.getPreviewUrl(previewResource.id) : null}
        downloadUrl={previewResource ? http.getDownloadUrl(previewResource.id) : null}
        onClose={() => setPreviewResource(null)}
      />
    </div>
  );
}
