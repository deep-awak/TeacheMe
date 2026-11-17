import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Folder, FolderLock, FolderPlus, Share2, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import { CreateLibraryFolderSchema, type LibraryFolder, type LibraryResource } from '../../shared/schemas';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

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
      const res = await http.listLibrary();
      setFolders(res.folders);
      setOwned(res.owned);
      setSharedWithMe(res.sharedWithMe);
      setUploadFolderId((current) =>
        current && res.folders.some((folder) => folder.id === current)
          ? current
          : res.folders.find((folder) => folder.nom.toLocaleLowerCase('fr') === 'documents')?.id ??
            res.folders[0]?.id ??
            '',
      );
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('titre', titre);
      fd.append('matiere', matiere);
      if (uploadFolderId) fd.append('folderId', uploadFolderId);
      if (file) {
        fd.append('file', file);
      } else {
        fd.append('noteContent', noteContent);
      }
      await http.uploadResource(fd);
      setTitre('');
      setMatiere('');
      setFile(null);
      setNoteContent('');
      setShowUpload(false);
      notify('Ressource ajoutée à votre bibliothèque privée.', 'success');
      await loadLibrary();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Envoi impossible.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = CreateLibraryFolderSchema.safeParse({ nom: newFolderName });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Nom de dossier invalide.', 'error');
      return;
    }

    setCreatingFolder(true);
    try {
      const { folder } = await http.createLibraryFolder(parsed.data);
      setFolders((current) => [...current, folder]);
      setSelectedFolderId(folder.id);
      setUploadFolderId(folder.id);
      setNewFolderName('');
      setShowCreateFolder(false);
      notify(`Dossier « ${folder.nom} » créé.`, 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création du dossier impossible.', 'error');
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
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Déplacement impossible.', 'error');
    } finally {
      setMovingResourceId(null);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharingResourceId) return;
    try {
      await http.shareResource(sharingResourceId, recipientIdent);
      notify(`Ressource partagée avec ${recipientIdent}.`, 'success');
      setSharingResourceId(null);
      setRecipientIdent('');
      await loadLibrary();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Partage impossible.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await http.deleteResource(id);
      notify('Ressource supprimée.', 'info');
      await loadLibrary();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Suppression impossible.', 'error');
    }
  };

  const displayedList = tab === 'owned'
    ? owned.filter((resource) => selectedFolderId === null || resource.folderId === selectedFolderId)
    : sharedWithMe;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Bibliothèque privée</h2>
          <p className="text-sm text-[#525C6E]">
            Vos fichiers restent strictement privés, sauf lorsque vous les partagez avec un camarade.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Upload className="h-4 w-4" />
          <span>{showUpload ? 'Fermer' : 'Déposer une ressource'}</span>
        </button>
      </div>

      {/* Segmented Filter Control */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#F3F1ED] rounded-lg">
        <button
          type="button"
          onClick={() => setTab('owned')}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
            tab === 'owned' ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'
          }`}
        >
          Mes fichiers ({owned.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('shared')}
          className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
            tab === 'shared' ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'
          }`}
        >
          Partagés avec moi ({sharedWithMe.length})
        </button>
      </div>

      {tab === 'owned' && (
        <section aria-label="Dossiers de la bibliothèque" className="rounded-2xl border border-[#E7E3DD] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display font-semibold text-base text-[#1E2430]">Mes dossiers</h3>
              <p className="mt-1 text-xs text-[#788296]">Rangez vos ressources dans vos dossiers privés.</p>
            </div>
            <button type="button" onClick={() => setShowCreateFolder((visible) => !visible)} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-[#E7E3DD] px-3.5 py-2 text-sm font-medium text-[#A82E0E] transition hover:border-[#C43914] hover:bg-[#FDF2EE] sm:self-auto">
              <FolderPlus className="h-4 w-4" />
              {showCreateFolder ? 'Annuler' : 'Créer un dossier'}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={selectedFolderId === null}
              onClick={() => setSelectedFolderId(null)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${selectedFolderId === null ? 'border-[#C43914] bg-[#FDF2EE] text-[#A82E0E]' : 'border-[#E7E3DD] text-[#525C6E] hover:border-[#C43914]'}`}
            >
              <Folder className="h-4 w-4" />
              Toutes les ressources
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs">{owned.length}</span>
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                aria-pressed={selectedFolderId === folder.id}
                onClick={() => setSelectedFolderId(folder.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${selectedFolderId === folder.id ? 'border-[#C43914] bg-[#FDF2EE] text-[#A82E0E]' : 'border-[#E7E3DD] text-[#525C6E] hover:border-[#C43914]'}`}
              >
                <Folder className="h-4 w-4" />
                {folder.nom}
                <span className="rounded-full bg-[#F3F1ED] px-2 py-0.5 text-xs">{owned.filter((resource) => resource.folderId === folder.id).length}</span>
              </button>
            ))}
          </div>

          {showCreateFolder && (
            <form onSubmit={handleCreateFolder} className="mt-4 flex flex-col gap-2 border-t border-[#EEEAE5] pt-4 sm:flex-row">
              <label className="sr-only" htmlFor="new-library-folder">Nom du nouveau dossier</label>
              <input
                id="new-library-folder"
                required
                minLength={2}
                maxLength={50}
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                placeholder="Nom du dossier (ex. Histoire)"
                className="min-w-0 flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#C43914]"
              />
              <button type="submit" disabled={creatingFolder} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C43914] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#A82E0E] disabled:opacity-60">
                <FolderPlus className="h-4 w-4" />
                {creatingFolder ? 'Création…' : 'Ajouter le dossier'}
              </button>
            </form>
          )}
        </section>
      )}

      {showUpload && (
        <form
          onSubmit={handleUpload}
          className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4"
        >
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            Ajouter un cours, exercice ou vidéo (PDF, Office, MP4/WebM, ou note texte)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Titre</label>
              <input
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex: Fiche révision trigonométrie"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Matière</label>
              <input
                type="text"
                required
                value={matiere}
                onChange={(e) => setMatiere(e.target.value)}
                placeholder="Ex: Mathématiques"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="upload-folder" className="mb-1 block text-xs font-medium text-[#525C6E]">Enregistrer dans le dossier</label>
            <select id="upload-folder" value={uploadFolderId} onChange={(event) => setUploadFolderId(event.target.value)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm sm:max-w-sm">
              {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nom}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">
                Fichier (PDF, .docx, .pptx, .xlsx, .mp4, .txt)
              </label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-[#525C6E] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#E7E3DD] file:bg-[#FAF9F7] file:text-xs file:font-medium file:text-[#1E2430]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">
                Ou rédiger directement une note d’étude
              </label>
              <textarea
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Résumé du cours, formules clés, corrigé..."
                disabled={Boolean(file)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
            >
              {uploading ? 'Chiffrement et envoi...' : 'Enregistrer dans ma bibliothèque'}
            </button>
          </div>
        </form>
      )}

      {sharingResourceId && (
        <form
          onSubmit={handleShare}
          className="bg-white rounded-xl border border-[#C43914] p-4 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <span className="text-sm font-medium text-[#1E2430] whitespace-nowrap">
            Partager avec l’identifiant :
          </span>
          <input
            type="text"
            required
            value={recipientIdent}
            onChange={(e) => setRecipientIdent(e.target.value)}
            placeholder="ex: miora.rakoto ou nomena.andria"
            className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#C43914] text-white text-sm font-medium whitespace-nowrap"
            >
              Partager
            </button>
            <button
              type="button"
              onClick={() => setSharingResourceId(null)}
              className="px-3 py-2 rounded-lg border border-[#E7E3DD] text-sm text-[#525C6E] whitespace-nowrap"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />
      ) : displayedList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
          <FolderLock className="h-8 w-8 text-[#788296] mx-auto" />
          <p className="font-display font-semibold text-[#1E2430]">
            {tab === 'owned'
              ? selectedFolderId
                ? 'Ce dossier est vide'
                : 'Votre bibliothèque est vide'
              : 'Aucun document partagé avec vous'}
          </p>
          <p className="text-sm text-[#525C6E]">
            {tab === 'owned' && selectedFolderId
              ? 'Déposez une ressource directement dans ce dossier ou déplacez-y un fichier existant.'
              : tab === 'owned'
                ? 'Déposez vos fiches PDF, présentations ou notes pour les retrouver facilement.'
              : 'Lorsqu’un camarade vous partage une ressource par votre identifiant, elle apparaît ici.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
          {displayedList.map((res) => (
            <div
              key={res.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-[#F3F1ED] text-[#A82E0E] flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#525C6E]">
                    {res.matiere} · {res.type} · <span className="font-mono tabular-nums">{formatBytes(res.sizeBytes)}</span>
                    {tab === 'shared' ? ` · Partagé par ${res.ownerNom}` : ''}
                  </p>
                  <h4 className="font-display font-semibold text-base text-[#1E2430] truncate">
                    {res.titre}
                  </h4>
                  <p className="text-xs text-[#788296] truncate">
                    {res.fileName}
                    {res.sharedWithIdentifiants.length > 0
                      ? ` · Partagé avec : ${res.sharedWithIdentifiants.join(', ')}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tab === 'owned' && (
                  <label className="sr-only" htmlFor={`resource-folder-${res.id}`}>Dossier de {res.titre}</label>
                )}
                {tab === 'owned' && (
                  <select
                    id={`resource-folder-${res.id}`}
                    value={res.folderId ?? ''}
                    disabled={movingResourceId === res.id}
                    onChange={(event) => void handleMoveResource(res.id, event.target.value)}
                    className="max-w-36 rounded-lg border border-[#E7E3DD] bg-white px-2.5 py-2 text-xs text-[#525C6E] disabled:opacity-60"
                  >
                    <option value="">Sans dossier</option>
                    {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nom}</option>)}
                  </select>
                )}
                <a
                  href={http.getDownloadUrl(res.id)}
                  download={res.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#F3F1ED] text-xs font-medium text-[#1E2430] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger</span>
                </a>
                {tab === 'owned' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSharingResourceId(res.id);
                        setRecipientIdent('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E3DD] hover:border-[#C43914] hover:text-[#C43914] text-xs font-medium text-[#1E2430] whitespace-nowrap"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Partager</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(res.id)}
                      aria-label="Supprimer la ressource"
                      className="p-2 rounded-lg border border-[#E7E3DD] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-[#525C6E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
