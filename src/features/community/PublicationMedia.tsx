import type { PublicationImageKey } from '@/shared';
import { publicAsset } from '@/lib/publicAsset';

const storysetCollabImg = publicAsset('assets/images/storyset/storyset_online_collab_1796713492681.webp');
const storysetContactImg = publicAsset('assets/images/storyset/storyset_contact_mentor_1796713494007.webp');

export const publicationImageOptions: Array<{ value: PublicationImageKey; label: string }> = [
  { value: 'COLLABORATION', label: 'Échange et collaboration' },
  { value: 'ORIENTATION', label: 'Orientation et découverte' },
];

const imageSources: Record<PublicationImageKey, string> = {
  COLLABORATION: storysetCollabImg,
  ORIENTATION: storysetContactImg,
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
          className="mx-auto h-auto w-full max-w-[480px] object-contain"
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
