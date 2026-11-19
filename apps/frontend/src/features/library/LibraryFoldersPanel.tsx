import type { FormEvent } from 'react';
import { Folder, FolderPlus } from 'lucide-react';
import type { LibraryFolder } from '@teachme/shared';
import { Button, Card, CardContent, Input, Separator } from '@/components/ui';
import { cn } from 'cn';

type Props = {
  folders: LibraryFolder[];
  folderCounts: Record<string, number>;
  totalCount: number;
  selectedFolderId: string | null;
  showCreateFolder: boolean;
  folderName: string;
  creatingFolder: boolean;
  onSelectFolder: (folderId: string | null) => void;
  onToggleCreate: () => void;
  onFolderNameChange: (value: string) => void;
  onCreateFolder: (event: FormEvent<HTMLFormElement>) => void;
};

export function LibraryFoldersPanel(props: Props) {
  const { folders, folderCounts, totalCount, selectedFolderId, showCreateFolder, folderName, creatingFolder } = props;
  return (
    <Card size="sm" aria-label="Dossiers de la bibliothèque">
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">Mes dossiers</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Rangez vos ressources dans vos dossiers privés.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={props.onToggleCreate}
            className="self-start sm:self-auto"
          >
            <FolderPlus className="h-4 w-4" />
            <span>{showCreateFolder ? 'Annuler' : 'Créer un dossier'}</span>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={selectedFolderId === null}
            onClick={() => props.onSelectFolder(null)}
            className={cn(
              'h-9 px-3.5',
              selectedFolderId === null && 'border-primary bg-accent text-accent-foreground hover:bg-accent',
            )}
          >
            <Folder className="h-4 w-4" />
            <span>Toutes les ressources</span>
            <span className="font-mono text-xs tabular-nums opacity-75">({totalCount})</span>
          </Button>
          {folders.map((folder) => {
            const active = selectedFolderId === folder.id;
            return (
              <Button
                key={folder.id}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={active}
                onClick={() => props.onSelectFolder(folder.id)}
                className={cn(
                  'h-9 px-3.5',
                  active && 'border-primary bg-accent text-accent-foreground hover:bg-accent',
                )}
              >
                <Folder className="h-4 w-4" />
                <span>{folder.nom}</span>
                <span className="font-mono text-xs tabular-nums opacity-75">
                  ({folderCounts[folder.id] ?? 0})
                </span>
              </Button>
            );
          })}
        </div>

        {showCreateFolder && (
          <>
            <Separator />
            <form onSubmit={props.onCreateFolder} className="flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="new-library-folder">
                Nom du nouveau dossier
              </label>
              <Input
                id="new-library-folder"
                required
                minLength={2}
                maxLength={50}
                value={folderName}
                onChange={(event) => props.onFolderNameChange(event.target.value)}
                placeholder="Nom du dossier (ex. Histoire)"
                className="flex-1"
              />
              <Button type="submit" disabled={creatingFolder}>
                <FolderPlus className="h-4 w-4" />
                <span>{creatingFolder ? 'Création…' : 'Ajouter le dossier'}</span>
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
