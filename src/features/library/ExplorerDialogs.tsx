import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Download,
  FileUp,
  Globe,
  Lock,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  LibraryFolder,
  LibraryRecipientOption,
  LibraryResource,
  ResourceVisibility,
} from '@/shared';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  NativeSelect,
  ProfileAvatar,
  Progress,
  ProgressLabel,
  ProgressValue,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';
import {
  buildIndentedFolderOptions,
  ExplorerFileIcon,
  formatExplorerBytes,
} from '@/features/library/ExplorerIcons';
import type { HttpClient } from '@/lib/httpClient';
import { cn } from 'cn';

function collectDescendantIds(folders: LibraryFolder[], targetId: string): Set<string> {
  const result = new Set<string>([targetId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const folder of folders) {
      if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
        result.add(folder.id);
        changed = true;
      }
    }
  }
  return result;
}

const VISIBILITY_CHOICES: ReadonlyArray<{
  value: ResourceVisibility;
  label: string;
  description: string;
  Icon: typeof Lock;
}> = [
    {
      value: 'PRIVATE',
      label: 'Privé (moi uniquement)',
      description: 'Accessible uniquement depuis votre compte TeachMe.',
      Icon: Lock,
    },
    {
      value: 'SHARED_WITH_USERS',
      label: 'Partagé avec des étudiants',
      description: 'Accessible uniquement aux camarades sélectionnés ci-dessous.',
      Icon: Users,
    },
    {
      value: 'SHARED_WITH_CLASS',
      label: 'Proposer à ma classe',
      description: 'Visible par la classe après validation du superadmin.',
      Icon: Users,
    },
    {
      value: 'SHARED_WITH_GROUP',
      label: 'Proposer à mon groupe',
      description: 'Visible au groupe après validation par son délégué élu.',
      Icon: Users,
    },
    {
      value: 'PUBLIC_PLATFORM',
      label: 'Proposer à toute la plateforme',
      description: 'Visible par tous après validation du superadmin.',
      Icon: Globe,
    },
  ];

/* ------------------ Upload Dialog ------------------ */

export function ExplorerUploadDialog({
  open,
  folders,
  rootFolderId,
  defaultFolderId,
  http,
  uploading,
  uploadProgress,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  folders: LibraryFolder[];
  rootFolderId: string | null;
  defaultFolderId: string | null;
  http: HttpClient;
  uploading: boolean;
  uploadProgress: number;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formData: FormData) => Promise<void>;
}) {
  const [mode, setMode] = useState<'file' | 'note'>('file');
  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [folderId, setFolderId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [visibility, setVisibility] = useState<ResourceVisibility>('PRIVATE');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [recipients, setRecipients] = useState<LibraryRecipientOption[]>([]);
  const [selectedIdents, setSelectedIdents] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const folderOptions = buildIndentedFolderOptions(folders, rootFolderId);

  useEffect(() => {
    if (!open) return;
    const preferred =
      (defaultFolderId && folders.some((f) => f.id === defaultFolderId) ? defaultFolderId : null) ??
      folders.find((f) => f.defaultKey === 'livres')?.id ??
      rootFolderId ??
      '';
    setFolderId(preferred);
  }, [open, defaultFolderId, folders, rootFolderId]);

  useEffect(() => {
    if (!open || visibility !== 'SHARED_WITH_USERS') return;
    let active = true;
    const timer = setTimeout(() => {
      void http
        .listLibraryRecipients(recipientSearch || undefined)
        .then((res) => {
          if (active) setRecipients(res.recipients);
        })
        .catch(() => {
          if (active) setRecipients([]);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, visibility, recipientSearch, http]);

  const handlePickedFile = (picked: File | null) => {
    setFile(picked);
    if (picked && !titre.trim()) {
      setTitre(picked.name.replace(/\.[^.]+$/, ''));
    }
  };

  const toggleIdent = (ident: string) => {
    setSelectedIdents((prev) =>
      prev.includes(ident) ? prev.filter((item) => item !== ident) : [...prev, ident],
    );
  };

  const handleFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const formData = new FormData();
    formData.append('titre', titre.trim());
    formData.append('matiere', matiere.trim());
    if (folderId) formData.append('folderId', folderId);
    formData.append('visibility', visibility);
    if (visibility === 'SHARED_WITH_USERS' && selectedIdents.length > 0) {
      formData.append('sharedWithIdentifiants', JSON.stringify(selectedIdents));
    }
    if (mode === 'file' && file) {
      formData.append('file', file);
    } else {
      formData.append('noteContent', noteContent);
    }
    await onSubmit(formData);
    setTitre('');
    setMatiere('');
    setFile(null);
    setNoteContent('');
    setVisibility('PRIVATE');
    setSelectedIdents([]);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!uploading) onOpenChange(next); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            Déposer une ressource dans mon Drive
          </DialogTitle>
          <DialogDescription>
            Le fichier est conservé dans votre Google Drive. Les propositions de partage attendent l’approbation requise.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleFormSubmit(event)} className="space-y-4">
          <Tabs value={mode} onValueChange={(next) => setMode(next as 'file' | 'note')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="file">Importer un fichier</TabsTrigger>
              <TabsTrigger value="note">Rédiger une note</TabsTrigger>
            </TabsList>
          </Tabs>

          {mode === 'file' ? (
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                handlePickedFile(event.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-5 text-center transition-colors',
                dragActive ? 'border-primary bg-accent/50' : 'border-border bg-muted/30',
              )}
            >
              <FileUp className="h-7 w-7 text-primary" />
              <p className="text-sm font-medium text-foreground">
                {file ? file.name : 'Glissez un fichier ici ou parcourez votre appareil'}
              </p>
              <p className="text-xs text-muted-foreground">
                PDF, Office (.docx, .pptx, .xlsx), Vidéo (.mp4, .webm), Audio (.mp3, .wav, .ogg, .m4a), Note (.txt, .md)
              </p>
              <Input
                id="explorer-upload-file"
                type="file"
                required={mode === 'file' && !file}
                onChange={(event) => handlePickedFile(event.target.files?.[0] ?? null)}
                className="mt-1 h-auto max-w-xs cursor-pointer py-1.5 text-xs"
              />
            </div>
          ) : (
            <FormField label="Contenu de la note d’étude" htmlFor="explorer-upload-note">
              <Textarea
                id="explorer-upload-note"
                rows={4}
                required={mode === 'note'}
                value={noteContent}
                onChange={(event) => setNoteContent(event.target.value)}
                placeholder="Formules clés, plan de révision, résumé de cours…"
              />
            </FormField>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Titre" htmlFor="explorer-upload-title">
              <Input
                id="explorer-upload-title"
                required
                minLength={2}
                value={titre}
                onChange={(event) => setTitre(event.target.value)}
                placeholder="Ex: Trigonométrie chapitre 2"
              />
            </FormField>
            <FormField label="Matière" htmlFor="explorer-upload-subject">
              <Input
                id="explorer-upload-subject"
                required
                minLength={2}
                value={matiere}
                onChange={(event) => setMatiere(event.target.value)}
                placeholder="Ex: Mathématiques"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Dossier de destination" htmlFor="explorer-upload-folder">
              <NativeSelect
                id="explorer-upload-folder"
                value={folderId}
                onChange={(event) => setFolderId(event.target.value)}
              >
                {folderOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField label="Visibilité sur TeachMe" htmlFor="explorer-upload-visibility">
              <NativeSelect
                id="explorer-upload-visibility"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value as ResourceVisibility)}
              >
                <option value="PRIVATE">Privé (moi uniquement)</option>
                <option value="SHARED_WITH_USERS">Partagé avec des étudiants</option>
                <option value="SHARED_WITH_CLASS">Proposer à ma classe</option>
                <option value="SHARED_WITH_GROUP">Proposer à mon groupe</option>
                <option value="PUBLIC_PLATFORM">Proposer à toute la plateforme</option>
              </NativeSelect>
            </FormField>
          </div>

          {visibility === 'SHARED_WITH_USERS' && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={recipientSearch}
                  onChange={(event) => setRecipientSearch(event.target.value)}
                  placeholder="Rechercher un camarade par nom ou identifiant…"
                  className="h-8 bg-background pl-8 text-xs"
                />
              </div>
              <div className="max-h-32 space-y-1 overflow-y-auto">
                {recipients.map((rec) => {
                  const checked = selectedIdents.includes(rec.identifiant);
                  return (
                    <label
                      key={rec.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-background"
                    >
                      <span className="flex items-center gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleIdent(rec.identifiant)}
                        />
                        <span className="font-medium text-foreground">{rec.nomComplet}</span>
                        <span className="text-muted-foreground">({rec.identifiant})</span>
                      </span>
                      {rec.classeNom && (
                        <span className="text-muted-foreground">{rec.classeNom}</span>
                      )}
                    </label>
                  );
                })}
                {recipients.length === 0 && (
                  <p className="py-2 text-center text-xs text-muted-foreground">
                    Aucun étudiant correspondant trouvé.
                  </p>
                )}
              </div>
            </div>
          )}

          {uploading && (
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <Progress value={uploadProgress}>
                <ProgressLabel className="text-xs">Envoi vers votre espace Drive…</ProgressLabel>
                <ProgressValue className="text-xs font-mono tabular-nums">
                  {() => `${uploadProgress}%`}
                </ProgressValue>
              </Progress>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? 'Envoi en cours…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Create / Rename Folder Dialog ------------------ */

export function ExplorerFolderDialog({
  open,
  mode,
  initialName,
  saving,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  mode: 'create' | 'rename';
  initialName: string;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);

  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) onOpenChange(next); }}>
      <DialogContent className="rounded-2xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            {mode === 'create' ? 'Nouveau dossier' : 'Renommer le dossier'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Ce sous-dossier sera créé dans l’emplacement actuel de votre espace Drive.'
              : 'Le nouveau nom sera appliqué immédiatement dans votre espace Drive.'}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit(name.trim());
          }}
          className="space-y-4"
        >
          <FormField label="Nom du dossier" htmlFor="explorer-folder-name">
            <Input
              id="explorer-folder-name"
              required
              minLength={1}
              maxLength={60}
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex: Physique · Chapitre 3"
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? 'Enregistrement…' : mode === 'create' ? 'Créer' : 'Renommer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Rename File Dialog ------------------ */

export function ExplorerRenameFileDialog({
  resource,
  saving,
  onClose,
  onSubmit,
}: {
  resource: LibraryResource | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (titre: string, fileName: string) => Promise<void>;
}) {
  const [titre, setTitre] = useState('');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (resource) {
      setTitre(resource.titre);
      setFileName(resource.fileName);
    }
  }, [resource]);

  return (
    <Dialog open={Boolean(resource)} onOpenChange={(next) => { if (!next && !saving) onClose(); }}>
      <DialogContent className="rounded-2xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            Renommer la ressource
          </DialogTitle>
          <DialogDescription>
            Modifiez le titre affiché et le nom du fichier dans votre Drive.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit(titre.trim(), fileName.trim());
          }}
          className="space-y-4"
        >
          <FormField label="Titre de la ressource" htmlFor="rename-file-title">
            <Input
              id="rename-file-title"
              required
              minLength={2}
              maxLength={120}
              value={titre}
              onChange={(event) => setTitre(event.target.value)}
            />
          </FormField>
          <FormField label="Nom du fichier" htmlFor="rename-file-name">
            <Input
              id="rename-file-name"
              required
              minLength={1}
              maxLength={160}
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || titre.trim().length < 2 || !fileName.trim()}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Move File / Folder Dialog ------------------ */

export function ExplorerMoveDialog({
  target,
  folders,
  rootFolderId,
  saving,
  onClose,
  onSubmit,
}: {
  target: { kind: 'folder'; folder: LibraryFolder } | { kind: 'resource'; resource: LibraryResource } | null;
  folders: LibraryFolder[];
  rootFolderId: string | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (destinationFolderId: string) => Promise<void>;
}) {
  const excludedIds =
    target?.kind === 'folder' ? collectDescendantIds(folders, target.folder.id) : undefined;
  const options = buildIndentedFolderOptions(folders, rootFolderId, excludedIds);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (!target) return;
    const currentParent =
      target.kind === 'folder' ? target.folder.parentId : target.resource.folderId;
    const fallback = options.find((opt) => opt.id !== currentParent)?.id ?? options[0]?.id ?? '';
    setSelectedId(currentParent && !excludedIds?.has(currentParent) ? currentParent : fallback);
  }, [target]);

  return (
    <Dialog open={Boolean(target)} onOpenChange={(next) => { if (!next && !saving) onClose(); }}>
      <DialogContent className="rounded-2xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            Déplacer « {target?.kind === 'folder' ? target.folder.nom : target?.resource.titre} »
          </DialogTitle>
          <DialogDescription>
            Choisissez le dossier de destination dans votre espace Drive.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (selectedId) void onSubmit(selectedId);
          }}
          className="space-y-4"
        >
          <FormField label="Dossier de destination" htmlFor="move-destination-folder">
            <NativeSelect
              id="move-destination-folder"
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || !selectedId}>
              {saving ? 'Déplacement…' : 'Déplacer ici'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Visibility & Share Dialog ------------------ */

export function ExplorerVisibilityDialog({
  resource,
  http,
  saving,
  onClose,
  onSave,
}: {
  resource: LibraryResource | null;
  http: HttpClient;
  saving: boolean;
  onClose: () => void;
  onSave: (visibility: ResourceVisibility, sharedWithIdentifiants: string[]) => Promise<void>;
}) {
  const [visibility, setVisibility] = useState<ResourceVisibility>('PRIVATE');
  const [selectedIdents, setSelectedIdents] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [recipients, setRecipients] = useState<LibraryRecipientOption[]>([]);

  useEffect(() => {
    if (!resource) return;
    setVisibility(resource.visibility);
    setSelectedIdents(resource.sharedWithIdentifiants);
    setSearch('');
  }, [resource]);

  useEffect(() => {
    if (!resource || visibility !== 'SHARED_WITH_USERS') return;
    let active = true;
    const timer = setTimeout(() => {
      void http
        .listLibraryRecipients(search || undefined)
        .then((res) => {
          if (active) setRecipients(res.recipients);
        })
        .catch(() => {
          if (active) setRecipients([]);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [resource, visibility, search, http]);

  const toggleIdent = (ident: string) => {
    setSelectedIdents((prev) =>
      prev.includes(ident) ? prev.filter((item) => item !== ident) : [...prev, ident],
    );
  };

  return (
    <Dialog open={Boolean(resource)} onOpenChange={(next) => { if (!next && !saving) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            Visibilité & partage
          </DialogTitle>
          <DialogDescription>
            Définissez qui peut consulter « {resource?.titre} » sur TeachMe. Aucun lien Drive externe n’est jamais généré.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void onSave(visibility, selectedIdents);
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            {VISIBILITY_CHOICES.map((choice) => {
              const Icon = choice.Icon;
              const active = visibility === choice.value;
              return (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => setVisibility(choice.value)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                    active
                      ? 'border-primary bg-accent/55'
                      : 'border-border bg-background hover:bg-muted/40',
                  )}
                >
                  <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground')} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{choice.label}</p>
                    <p className="text-xs text-muted-foreground">{choice.description}</p>
                  </div>
                  {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>

          {visibility === 'SHARED_WITH_USERS' && (
            <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-3">
              {selectedIdents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedIdents.map((ident) => (
                    <button
                      key={ident}
                      type="button"
                      onClick={() => toggleIdent(ident)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:border-destructive/40 hover:text-destructive"
                    >
                      <span>{ident}</span>
                      <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher un étudiant par nom ou identifiant…"
                  className="h-8 bg-background pl-8 text-xs"
                />
              </div>

              <div className="max-h-40 space-y-1 overflow-y-auto">
                {recipients.map((rec) => {
                  const checked = selectedIdents.includes(rec.identifiant);
                  return (
                    <label
                      key={rec.id}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-background"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleIdent(rec.identifiant)}
                        />
                        <ProfileAvatar avatarId={rec.avatarId} name={rec.nomComplet} size="sm" />
                        <span className="truncate font-medium text-foreground">{rec.nomComplet}</span>
                        <span className="truncate text-muted-foreground">({rec.identifiant})</span>
                      </span>
                      {rec.classeNom && (
                        <span className="shrink-0 text-muted-foreground">{rec.classeNom}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={
                saving || (visibility === 'SHARED_WITH_USERS' && selectedIdents.length === 0)
              }
            >
              {saving ? 'Application…' : 'Enregistrer les accès'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Delete Confirmation Dialog ------------------ */

export function ExplorerDeleteDialog({
  target,
  deleting,
  onClose,
  onConfirm,
}: {
  target: { kind: 'folder'; folder: LibraryFolder } | { kind: 'resource'; resource: LibraryResource } | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(next) => { if (!next && !deleting) onClose(); }}>
      <DialogContent className="rounded-2xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold">
            {target?.kind === 'folder' ? 'Supprimer ce dossier ?' : 'Supprimer ce fichier ?'}
          </DialogTitle>
          <DialogDescription>
            {target?.kind === 'folder'
              ? `Le dossier « ${target.folder.nom} » ainsi que tous ses sous-dossiers et fichiers qu’il contient seront supprimés définitivement.`
              : `Le fichier « ${target?.resource.titre} » sera supprimé définitivement de votre espace Drive.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={deleting} onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => void onConfirm()}
          >
            <Trash2 className="h-4 w-4" />
            <span>{deleting ? 'Suppression…' : 'Supprimer définitivement'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------ Secure File Preview Dialog ------------------ */

export function ExplorerPreviewDialog({
  resource,
  previewUrl,
  downloadUrl,
  onClose,
}: {
  resource: LibraryResource | null;
  previewUrl: string | null;
  downloadUrl: string | null;
  onClose: () => void;
}) {
  const [noteText, setNoteText] = useState<string | null>(null);
  const [loadingNote, setLoadingNote] = useState(false);

  useEffect(() => {
    if (!resource || !previewUrl || resource.type !== 'NOTE') {
      setNoteText(null);
      return;
    }
    let active = true;
    setLoadingNote(true);
    void fetch(previewUrl, { credentials: 'include' })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Impossible de lire la note.'))))
      .then((text) => {
        if (active) setNoteText(text);
      })
      .catch(() => {
        if (active) setNoteText('Aperçu indisponible pour cette note.');
      })
      .finally(() => {
        if (active) setLoadingNote(false);
      });
    return () => {
      active = false;
    };
  }, [resource, previewUrl]);

  return (
    <Dialog open={Boolean(resource)} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-start gap-3 pr-8">
            {resource && <ExplorerFileIcon type={resource.type} />}
            <div className="min-w-0">
              <DialogTitle className="truncate font-display text-lg font-semibold">
                {resource?.titre}
              </DialogTitle>
              <DialogDescription className="truncate">
                {resource?.fileName} · {resource?.matiere} ·{' '}
                {resource ? formatExplorerBytes(resource.sizeBytes) : ''}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {resource && previewUrl && (
          <div className="overflow-hidden rounded-xl border border-border bg-muted/20">
            {resource.type === 'PDF' && (
              <iframe
                title={resource.titre}
                src={previewUrl}
                className="h-[60vh] w-full bg-white"
              />
            )}
            {resource.type === 'VIDEO' && (
              <video
                src={previewUrl}
                controls
                className="max-h-[60vh] w-full bg-black"
              />
            )}
            {resource.type === 'AUDIO' && (
              <div className="flex flex-col items-center gap-3 p-8">
                <p className="text-sm font-medium text-foreground">{resource.fileName}</p>
                <audio src={previewUrl} controls className="w-full max-w-md" />
              </div>
            )}
            {resource.type === 'NOTE' && (
              <div className="max-h-[55vh] overflow-y-auto bg-background p-5">
                {loadingNote ? (
                  <p className="text-sm text-muted-foreground">Chargement de la note…</p>
                ) : (
                  <pre className="font-sans text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                    {noteText}
                  </pre>
                )}
              </div>
            )}
            {resource.type === 'OFFICE' && (
              <div className="flex flex-col items-center gap-2 p-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  Aperçu navigateur non disponible pour les documents Office ({resource.fileName}).
                </p>
                <p className="text-xs text-muted-foreground">
                  Téléchargez le fichier pour l’ouvrir avec LibreOffice, Word, PowerPoint ou Excel.
                </p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Fermer
          </Button>
          {resource && downloadUrl && (
            <a
              href={downloadUrl}
              download={resource.fileName}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Download className="h-4 w-4" />
              <span>Télécharger</span>
            </a>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
