import React, { useEffect, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CreateLibraryFolderSchema } from '@teachme/shared';
import { LibraryFoldersPanel } from '@/features/library/LibraryFoldersPanel';
import { LibraryResources } from '@/features/library/LibraryResources';
import { LibraryUploadForm } from '@/features/library/LibraryUploadForm';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FeedbackAlert,
  FormField,
  Input,
  LoadMoreButton,
  PageHeader,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui';

export function LibraryView() {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'owned' | 'shared'>('owned');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [uploadFolderId, setUploadFolderId] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [movingResourceId, setMovingResourceId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sharingResourceId, setSharingResourceId] = useState<string | null>(null);
  const [recipientIdent, setRecipientIdent] = useState('');

  const libraryQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'library', tab, selectedFolderId ?? ''),
    queryFn: ({ pageParam }) =>
      http.listLibrary({
        scope: tab,
        ...(tab === 'owned' && selectedFolderId ? { folderId: selectedFolderId } : {}),
        cursor: pageParam,
        limit: 20,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.resources.hasMore ? lastPage.resources.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
  });
  const folders = libraryQuery.data?.pages[0]?.folders ?? [];
  const resourcePages = libraryQuery.data?.pages ?? [];
  const resources = resourcePages.flatMap((page) => page.resources.items);
  const folderCounts = resourcePages[0]?.folderCounts ?? {};
  const counts = resourcePages[0]?.counts ?? { owned: 0, sharedWithMe: 0 };
  const loading = libraryQuery.isPending;
  const loadLibrary = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'library') });

  useEffect(() => {
    if (uploadFolderId && folders.some((folder) => folder.id === uploadFolderId)) return;
    const defaultFolder = folders.find((folder) => folder.nom.toLocaleLowerCase('fr') === 'documents') ?? folders[0];
    if (defaultFolder) setUploadFolderId(defaultFolder.id);
  }, [folders, uploadFolderId]);

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('titre', titre);
      formData.append('matiere', matiere);
      if (uploadFolderId) formData.append('folderId', uploadFolderId);
      if (file) formData.append('file', file);
      else formData.append('noteContent', noteContent);
      await http.uploadResource(formData);
      setTitre('');
      setMatiere('');
      setFile(null);
      setNoteContent('');
      setShowUpload(false);
      notify('Ressource ajoutée à votre bibliothèque privée.', 'success');
      await loadLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Envoi impossible.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateFolder = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = CreateLibraryFolderSchema.safeParse({ nom: newFolderName });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Nom de dossier invalide.', 'error');
      return;
    }
    setCreatingFolder(true);
    try {
      const { folder } = await http.createLibraryFolder(parsed.data);
      await loadLibrary();
      setSelectedFolderId(folder.id);
      setUploadFolderId(folder.id);
      setNewFolderName('');
      setShowCreateFolder(false);
      notify(`Dossier « ${folder.nom} » créé.`, 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Création du dossier impossible.', 'error');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleMoveResource = async (resourceId: string, folderId: string) => {
    setMovingResourceId(resourceId);
    try {
      await http.moveResourceToFolder(resourceId, folderId || null);
      await loadLibrary();
      notify('Dossier de la ressource mis à jour.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Déplacement impossible.', 'error');
    } finally {
      setMovingResourceId(null);
    }
  };

  const handleShare = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!sharingResourceId) return;
    try {
      await http.shareResource(sharingResourceId, recipientIdent);
      notify(`Ressource partagée avec ${recipientIdent}.`, 'success');
      setSharingResourceId(null);
      setRecipientIdent('');
      await loadLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Partage impossible.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await http.deleteResource(id);
      notify('Ressource supprimée.', 'info');
      await loadLibrary();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Suppression impossible.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bibliothèque privée"
        description="Vos fichiers restent strictement privés, sauf lorsque vous les partagez avec un camarade."
        actions={
          <Button type="button" onClick={() => setShowUpload((visible) => !visible)}>
            <Upload className="h-4 w-4" />
            <span>{showUpload ? 'Fermer' : 'Déposer une ressource'}</span>
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(next) => setTab(next as 'owned' | 'shared')}>
        <TabsList className="h-auto p-1">
          <TabsTrigger value="owned" className="px-4 py-1.5">
            Mes fichiers ({counts.owned})
          </TabsTrigger>
          <TabsTrigger value="shared" className="px-4 py-1.5">
            Partagés avec moi ({counts.sharedWithMe})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {libraryQuery.error && (
        <FeedbackAlert tone="error">
          {libraryQuery.error instanceof HttpApiError ? libraryQuery.error.message : 'Erreur de chargement.'}
        </FeedbackAlert>
      )}

      {tab === 'owned' && (
        <LibraryFoldersPanel
          folders={folders}
          folderCounts={folderCounts}
          totalCount={counts.owned}
          selectedFolderId={selectedFolderId}
          showCreateFolder={showCreateFolder}
          folderName={newFolderName}
          creatingFolder={creatingFolder}
          onSelectFolder={setSelectedFolderId}
          onToggleCreate={() => setShowCreateFolder((value) => !value)}
          onFolderNameChange={setNewFolderName}
          onCreateFolder={(event) => void handleCreateFolder(event)}
        />
      )}

      {showUpload && (
        <LibraryUploadForm
          folders={folders}
          folderId={uploadFolderId}
          title={titre}
          subject={matiere}
          file={file}
          noteContent={noteContent}
          uploading={uploading}
          onFolderChange={setUploadFolderId}
          onTitleChange={setTitre}
          onSubjectChange={setMatiere}
          onFileChange={setFile}
          onNoteChange={setNoteContent}
          onSubmit={(event) => void handleUpload(event)}
        />
      )}

      <Dialog open={Boolean(sharingResourceId)} onOpenChange={(open) => { if (!open) setSharingResourceId(null); }}>
        <DialogContent className="rounded-2xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold">Partager la ressource</DialogTitle>
            <DialogDescription>
              Saisissez l’identifiant TeachMe du camarade qui pourra consulter et télécharger ce document.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void handleShare(event)} className="space-y-4">
            <FormField label="Identifiant du destinataire" htmlFor="share-resource-ident">
              <Input
                id="share-resource-ident"
                required
                value={recipientIdent}
                onChange={(event) => setRecipientIdent(event.target.value)}
                placeholder="ex: miora.rakoto ou nomena.andria"
              />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSharingResourceId(null)}>
                Annuler
              </Button>
              <Button type="submit">Partager</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <LibraryResources
        resources={resources}
        folders={folders}
        tab={tab}
        selectedFolderId={selectedFolderId}
        loading={loading}
        movingResourceId={movingResourceId}
        getDownloadUrl={http.getDownloadUrl}
        onMove={(id, folderId) => void handleMoveResource(id, folderId)}
        onShare={(id) => {
          setSharingResourceId(id);
          setRecipientIdent('');
        }}
        onDelete={(id) => void handleDelete(id)}
      />

      <LoadMoreButton
        hasNextPage={libraryQuery.hasNextPage}
        isFetching={libraryQuery.isFetchingNextPage}
        onLoadMore={() => void libraryQuery.fetchNextPage()}
        label="Charger plus de ressources"
      />
    </div>
  );
}
