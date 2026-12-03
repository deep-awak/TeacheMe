import type { CourseAsset } from '@/shared';
import { normalizeApiBaseUrl } from '@/lib/httpClient';

export function CourseAssets({ assets }: { assets: CourseAsset[] }) {
  if (assets.length === 0) return <p className="mt-3 text-sm text-[#788296]">Aucun document joint.</p>;
  const apiBase = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '');
  return (
    <ul className="mt-4 space-y-3">
      {assets.map((asset) => {
        const url = asset.driveFileId ? `${apiBase}${asset.url}` : asset.url;
        return (
        <li key={asset.id}>
          {asset.mimeType.startsWith('image/') ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="block">
              <img src={url} alt={asset.fileName} loading="lazy" className="max-h-96 rounded-xl object-contain" />
              <span className="mt-1 block text-xs text-[#788296]">{asset.fileName}</span>
            </a>
          ) : asset.mimeType.startsWith('video/') ? (
            <figure>
              <video controls preload="metadata" className="max-h-96 w-full rounded-xl bg-black">
                <source src={url} type={asset.mimeType} />
              </video>
              <figcaption className="mt-1 text-xs text-[#788296]">{asset.fileName}</figcaption>
            </figure>
          ) : (
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#A82E0E] underline">
              Ouvrir le PDF : {asset.fileName}
            </a>
          )}
        </li>
        );
      })}
    </ul>
  );
}

export function CourseAssetUpload({
  courseId,
  disabled,
  onUpload,
}: {
  courseId: string;
  disabled: boolean;
  onUpload: (courseId: string, file: File) => void;
}) {
  return (
    <label className="mt-3 block text-xs font-medium text-[#525C6E]">
      Ajouter un média public
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,application/pdf"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUpload(courseId, file);
          event.target.value = '';
        }}
        className="mt-1 block w-full text-xs"
      />
      <span className="mt-1 block text-xs text-[#788296]">Images, vidéos MP4/WebM ou PDF · 50 Mo maximum.</span>
    </label>
  );
}
