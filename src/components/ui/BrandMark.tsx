import { useState } from 'react';
import { publicAsset } from '@/lib/publicAsset';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="h-10 w-10 rounded-lg overflow-hidden bg-[#B82510] shrink-0 flex items-center justify-center border border-[#9E1F0D]">
        {!imgError ? (
          <img
            src={publicAsset('assets/images/logo.png')}
            alt="Logo TeachMe"
            width={40}
            height={40}
            decoding="sync"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-display font-bold text-white text-sm tracking-tight">TM</span>
        )}
      </div>
      {!compact && (
        <div className="min-w-0">
          <span className="block font-display font-bold text-lg leading-tight text-[#1E2430] whitespace-nowrap">
            TeachMe
          </span>
        </div>
      )}
    </div>
  );
}
