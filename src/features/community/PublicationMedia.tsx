import type { PublicationImageKey } from '../../../../api_teachme/packages/shared/src';
import { publicAsset } from '@/lib/publicAsset';

export const publicationImageOptions: Array<{ value: PublicationImageKey; label: string }> = [
  { value: 'COLLABORATION', label: 'Échange et collaboration' },
  { value: 'ORIENTATION', label: 'Orientation et découverte' },
];

const imageSources: Record<PublicationImageKey, string> = {
  COLLABORATION: publicAsset('assets/images/online-collaboration.webp'),
  ORIENTATION: publicAsset('assets/images/contact-online.webp'),
};

export function PublicationMedia({
  imageKey,
  videoId,
  title,
}: {
  imageKey?: PublicationImageKey;
  videoId?: string;
  title: string;
}) {
  if (!imageKey && !videoId) return null;

  return (
    <div className="space-y-3">
      {imageKey && (
        <img
          src={imageSources[imageKey]}
          alt={`Illustration : ${title}`}
          loading="lazy"
          className="aspect-[16/8] w-full rounded-xl object-cover"
        />
      )}
      {videoId && (
        <div className="aspect-video overflow-hidden rounded-xl bg-[#1E2430]">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={`Vidéo : ${title}`}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
