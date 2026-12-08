import { useState } from 'react';
import { publicAsset } from '@/lib/publicAsset';

export function PageLoader({ label = 'Chargement de TeachMe' }: { label?: string }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className="teachme-flag-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#B22B13] select-none"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>

      {!imgError ? (
        <div className="teachme-logo-emerge relative h-[min(74vw,62vh,28rem)] w-[min(74vw,62vh,28rem)]">
          <img
            src={publicAsset('assets/images/logo.png')}
            alt="TeachMe"
            width={256}
            height={256}
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-contain opacity-[0.22]"
          />
          <img
            src={publicAsset('assets/images/logo.png')}
            alt=""
            aria-hidden="true"
            width={256}
            height={256}
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="teachme-logo-reveal absolute inset-0 h-full w-full object-contain"
          />
        </div>
      ) : (
        <span className="font-display text-6xl font-bold tracking-tight text-white sm:text-8xl">
          TeachMe
        </span>
      )}
    </div>
  );
}
