import React, { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CreateLibraryFolderSchema, type LibraryFolder, type LibraryResource } from '@teachme/shared';
import { LibraryFoldersPanel } from '@/features/library/LibraryFoldersPanel';
import { LibraryResources } from '@/features/library/LibraryResources';
import { LibraryUploadForm } from '@/features/library/LibraryUploadForm';

export function LibraryView() {
  const { http, notify } = useApp();
  const [tab, setTab] = useState<'owned' | 'shared'>('owned');
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [owned, setOwned] = useState<LibraryResource[]>([]);
  const [sharedWithMe, setSharedWithMe] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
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

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const result = await http.listLibrary();
      setFolders(result.folders);
      setOwned(result.owned);
      setSharedWithMe(result.sharedWithMe);
      setUploadFolderId((current) => current && result.folders.some((folder) => folder.id === current)
        ? current
        : result.folders.find((folder) => folder.nom.toLocaleLowerCase('fr') === 'documents')?.id ?? result.folders[0]?.id ?? '');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);
  useEffect(() => { void loadLibrary(); }, [loadLibrary]);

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
      setTitre(''); setMatiere(''); setFile(null); setNoteContent(''); setShowUpload(false);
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
      setFolders((current) => [...current, folder]);
      setSelectedFolderId(folder.id); setUploadFolderId(folder.id); setNewFolderName(''); setShowCreateFolder(false);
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
      setSharingResourceId(null); setRecipientIdent('');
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
  const displayedResources = tab === 'owned'
    ? owned.filter((resource) => selectedFolderId === null || resource.folderId === selectedFolderId)
    : sharedWithMe;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h2 className="font-display font-bold text-2xl text-[#1E2430]">Bibliothèque privée</h2><p className="text-sm text-[#525C6E]">Vos fichiers restent strictement privés, sauf lorsque vous les partagez avec un camarade.</p></div>
        <button type="button" onClick={() => setShowUpload((visible) => !visible)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"><Upload className="h-4 w-4" />{showUpload ? 'Fermer' : 'Déposer une ressource'}</button>
      </header>
      <div className="inline-flex items-center gap-1 p-1 bg-[#F3F1ED] rounded-lg">
        <button type="button" onClick={() => setTab('owned')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${tab === 'owned' ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'}`}>Mes fichiers ({owned.length})</button>
        <button type="button" onClick={() => setTab('shared')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${tab === 'shared' ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'}`}>Partagés avec moi ({sharedWithMe.length})</button>
      </div>
      {tab === 'owned' && (
        <LibraryFoldersPanel
          folders={folders} resources={owned} selectedFolderId={selectedFolderId}
          showCreateFolder={showCreateFolder} folderName={newFolderName} creatingFolder={creatingFolder}
          onSelectFolder={setSelectedFolderId} onToggleCreate={() => setShowCreateFolder((value) => !value)}
          onFolderNameChange={setNewFolderName} onCreateFolder={(event) => void handleCreateFolder(event)}
        />
      )}
      {showUpload && (
        <LibraryUploadForm
          folders={folders} folderId={uploadFolderId} title={titre} subject={matiere} file={file}
          noteContent={noteContent} uploading={uploading} onFolderChange={setUploadFolderId}
          onTitleChange={setTitre} onSubjectChange={setMatiere} onFileChange={setFile}
          onNoteChange={setNoteContent} onSubmit={(event) => void handleUpload(event)}
        />
      )}
      {sharingResourceId && (
        <form onSubmit={(event) => void handleShare(event)} className="bg-white rounded-xl border border-[#C43914] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <label htmlFor="share-resource-ident" className="text-sm font-medium text-[#1E2430] whitespace-nowrap">Partager avec l’identifiant :</label>
          <input id="share-resource-ident" required value={recipientIdent} onChange={(event) => setRecipientIdent(event.target.value)} placeholder="ex: miora.rakoto ou nomena.andria" className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <div className="flex items-center gap-2 shrink-0">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#C43914] text-white text-sm font-medium whitespace-nowrap">Partager</button>
            <button type="button" onClick={() => setSharingResourceId(null)} className="px-3 py-2 rounded-lg border border-[#E7E3DD] text-sm text-[#525C6E] whitespace-nowrap">Annuler</button>
          </div>
        </form>
      )}
      <LibraryResources
        resources={displayedResources} folders={folders} tab={tab} selectedFolderId={selectedFolderId}
        loading={loading} movingResourceId={movingResourceId} getDownloadUrl={http.getDownloadUrl}
        onMove={(id, folderId) => void handleMoveResource(id, folderId)}
        onShare={(id) => { setSharingResourceId(id); setRecipientIdent(''); }}
        onDelete={(id) => void handleDelete(id)}
      />
    </div>
  );
}
