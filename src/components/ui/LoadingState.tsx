import { useState } from 'react';
import type { LoadingStateProps } from '@/types/components';
import { PageLoader } from '@/components/ui/PageLoader';
import { publicAsset } from '@/lib/publicAsset';

export function LoadingState({ label = 'Chargement...', compact = false }: LoadingStateProps) {
  const [imgError, setImgError] = useState(false);

  if (!compact) {
    return <PageLoader label={label} />;
  }

  return (
    <div
      className="flex min-h-40 w-full items-center justify-center overflow-hidden rounded-2xl bg-[#B22B13] px-6 py-8 select-none"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      {!imgError ? (
        <img
          src={publicAsset('assets/images/logo.png')}
          alt="TeachMe"
          width={256}
          height={256}
          decoding="sync"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="teachme-flag-breathe h-32 w-32 object-contain sm:h-40 sm:w-40"
        />
      ) : (
        <span className="font-display text-3xl font-bold tracking-tight text-white">
          TeachMe
        </span>
      )}
    </div>
  );
}
