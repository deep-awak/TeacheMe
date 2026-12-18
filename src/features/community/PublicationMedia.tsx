import type { PublicationImageKey } from '@/shared';
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import mobileMentorSupportImg from '@/assets/images/mobile_mentor_support_real_1797401872329.jpg';

export const publicationImageOptions: Array<{ value: PublicationImageKey; label: string }> = [
  { value: 'COLLABORATION', label: 'Échange et collaboration' },
  { value: 'ORIENTATION', label: 'Orientation et découverte' },
];

const imageSources: Record<PublicationImageKey, string> = {
  COLLABORATION: mobileEventsWorkshopImg,
  ORIENTATION: mobileMentorSupportImg,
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
        <div className="mx-auto aspect-[16/10] w-full max-w-[520px] overflow-hidden rounded-2xl bg-[#F8FAFC]">
          <img
            src={imageSources[imageKey]}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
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
