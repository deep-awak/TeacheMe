import { useState } from 'react';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="h-10 w-10 rounded-lg overflow-hidden bg-[#C43914] shrink-0 flex items-center justify-center border border-[#A82E0E]">
        {!imgError ? (
          <img
            src="/assets/aistudio/image_97124019.png"
            alt="Logo Les Enfants du Soleil Madagascar"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-display font-bold text-white text-sm tracking-tight">ES</span>
        )}
      </div>
      {!compact && (
        <div className="min-w-0">
          <span className="block font-display font-bold text-lg leading-tight text-[#1E2430] whitespace-nowrap">
            TeachMe
          </span>
          <span className="block text-xs text-[#525C6E] truncate">
            Les Enfants du Soleil
          </span>
        </div>
      )}
    </div>
  );
}
