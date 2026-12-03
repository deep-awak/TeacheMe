import {
  FileAudio,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Globe,
  Lock,
  Users,
} from 'lucide-react';
import type { LibraryFolder, ResourceType, ResourceVisibility } from '@/shared';

type FolderPalette = {
  back: string;
  frontTop: string;
  frontBottom: string;
  glyph: string;
};

function resolveFolderPalette(folder: Pick<LibraryFolder, 'isRoot' | 'defaultKey'>): FolderPalette {
  if (folder.isRoot) {
    return {
      back: '#334155',
      frontTop: '#64748B',
      frontBottom: '#475569',
      glyph: '#F8FAFC',
    };
  }
  switch (folder.defaultKey) {
    case 'lessons':
      return {
        back: '#0369A1',
        frontTop: '#38BDF8',
        frontBottom: '#0284C7',
        glyph: '#E0F2FE',
      };
    case 'exercices':
      return {
        back: '#047857',
        frontTop: '#34D399',
        frontBottom: '#059669',
        glyph: '#D1FAE5',
      };
    case 'livres':
      return {
        back: '#9A2B0E',
        frontTop: '#E45C36',
        frontBottom: '#C43914',
        glyph: '#FDF2EE',
      };
    case 'audio':
      return {
        back: '#B45309',
        frontTop: '#FBBF24',
        frontBottom: '#D97706',
        glyph: '#FEF3C7',
      };
    default:
      return {
        back: '#D97706',
        frontTop: '#FCD34D',
        frontBottom: '#F59E0B',
        glyph: '#FFFBEB',
      };
  }
}

export function ExplorerFolderIcon({
  folder,
  size = 'md',
}: {
  folder: Pick<LibraryFolder, 'isRoot' | 'defaultKey'>;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette = resolveFolderPalette(folder);
  const dims =
    size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const gradId = `fld-${folder.defaultKey ?? (folder.isRoot ? 'root' : 'custom')}-${size}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`${dims} shrink-0 drop-shadow-xs`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="12" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.frontTop} />
          <stop offset="100%" stopColor={palette.frontBottom} />
        </linearGradient>
      </defs>
      {/* Back folder tab */}
      <path
        d="M5 12C5 9.79086 6.79086 8 9 8H18.5C19.812 8 21.038 8.6426 21.791 9.721L23.5 12.167H39C41.2091 12.167 43 13.9579 43 16.167V22H5V12Z"
        fill={palette.back}
      />
      {/* Paper sheet peek */}
      <rect x="8" y="13.5" width="32" height="6" rx="2" fill="#FFFFFF" fillOpacity="0.85" />
      {/* Front folder flap */}
      <path
        d="M4 17.5C4 15.8431 5.34315 14.5 7 14.5H41C42.6569 14.5 44 15.8431 44 17.5V36C44 38.7614 41.7614 41 39 41H9C6.23858 41 4 38.7614 4 36V17.5Z"
        fill={`url(#${gradId})`}
      />
      {/* Subtle top sheen */}
      <path
        d="M7 15.2H41C42.1 15.2 43 16 43.2 17H4.8C5 16 5.9 15.2 7 15.2Z"
        fill="#FFFFFF"
        fillOpacity="0.28"
      />
      {/* Domain glyph */}
      {folder.defaultKey === 'audio' && (
        <path
          d="M27.5 22.5V30.8C26.9 30.3 26.1 30 25.2 30C23.4 30 22 31.2 22 32.8C22 34.3 23.4 35.5 25.2 35.5C27 35.5 28.5 34.3 28.5 32.7V25.8L33 24.7V29.3C32.4 28.8 31.6 28.5 30.7 28.5C28.9 28.5 27.5 29.7 27.5 31.3C27.5 32.8 28.9 34 30.7 34C32.5 34 34 32.8 34 31.2V21.5L27.5 22.5Z"
          fill={palette.glyph}
          fillOpacity="0.92"
        />
      )}
      {folder.defaultKey === 'lessons' && (
        <path
          d="M17.5 23.5C19.8 23.5 21.8 24.3 23.5 25.5V34.5C21.8 33.4 19.8 32.7 17.5 32.7C16.6 32.7 15.7 32.8 15 33V23.8C15.8 23.6 16.6 23.5 17.5 23.5ZM30.5 23.5C31.4 23.5 32.2 23.6 33 23.8V33C32.3 32.8 31.4 32.7 30.5 32.7C28.2 32.7 26.2 33.4 24.5 34.5V25.5C26.2 24.3 28.2 23.5 30.5 23.5Z"
          fill={palette.glyph}
          fillOpacity="0.92"
        />
      )}
      {folder.defaultKey === 'exercices' && (
        <path
          d="M18 28.8L21.8 32.6L30.5 23.9"
          stroke={palette.glyph}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {folder.defaultKey === 'livres' && (
        <path
          d="M18.5 23H29.5C30.6 23 31.5 23.9 31.5 25V34.5L24 30.8L16.5 34.5V25C16.5 23.9 17.4 23 18.5 23Z"
          fill={palette.glyph}
          fillOpacity="0.92"
        />
      )}
    </svg>
  );
}

export function ExplorerFileIcon({ type }: { type: ResourceType }) {
  switch (type) {
    case 'PDF':
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-200/80">
          <FileText className="h-5 w-5" />
        </div>
      );
    case 'OFFICE':
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/80">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
      );
    case 'VIDEO':
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200/80">
          <Film className="h-5 w-5" />
        </div>
      );
    case 'AUDIO':
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
          <FileAudio className="h-5 w-5" />
        </div>
      );
    case 'NOTE':
    default:
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
          <FileCode2 className="h-5 w-5" />
        </div>
      );
  }
}

export function formatExplorerBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function formatExplorerDate(iso: string): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export function getVisibilitySummary(
  visibility: ResourceVisibility,
  sharedCount: number,
): { label: string; Icon: typeof Lock } {
  if (visibility === 'PUBLIC_PLATFORM') {
    return { label: 'Public plateforme', Icon: Globe };
  }
  if (visibility === 'SHARED_WITH_USERS') {
    return {
      label: sharedCount > 0 ? `Partagé (${sharedCount})` : 'Partage ciblé',
      Icon: Users,
    };
  }
  if (visibility === 'SHARED_WITH_CLASS') {
    return { label: 'Partagé avec la classe', Icon: Users };
  }
  if (visibility === 'SHARED_WITH_GROUP') {
    return { label: 'Partagé avec le groupe', Icon: Users };
  }
  return { label: 'Privé', Icon: Lock };
}

export function buildIndentedFolderOptions(
  folders: LibraryFolder[],
  rootFolderId: string | null,
  excludedIds?: Set<string>,
): Array<{ id: string; label: string; folder: LibraryFolder }> {
  const byParent = new Map<string, LibraryFolder[]>();
  for (const folder of folders) {
    if (excludedIds?.has(folder.id)) continue;
    const key = folder.parentId ?? '__root__';
    const list = byParent.get(key) ?? [];
    list.push(folder);
    byParent.set(key, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.nom.localeCompare(b.nom, 'fr');
    });
  }

  const options: Array<{ id: string; label: string; folder: LibraryFolder }> = [];
  const rootFolder = folders.find((f) => f.isRoot || f.id === rootFolderId);
  if (rootFolder && !excludedIds?.has(rootFolder.id)) {
    options.push({
      id: rootFolder.id,
      label: 'Mon espace Drive (racine)',
      folder: rootFolder,
    });
  }

  const visit = (parentId: string, depth: number) => {
    const children = byParent.get(parentId) ?? [];
    for (const child of children) {
      if (child.isRoot) continue;
      const prefix = depth > 0 ? `${'  '.repeat(depth)}└ ` : '';
      options.push({
        id: child.id,
        label: `${prefix}${child.nom}`,
        folder: child,
      });
      visit(child.id, depth + 1);
    }
  };

  if (rootFolder) {
    visit(rootFolder.id, 0);
  }
  return options;
}
