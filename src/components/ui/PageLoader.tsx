import { useState } from 'react';
import { publicAsset } from '@/lib/publicAsset';

export function PageLoader({ label = 'Chargement de TeachMe' }: { label?: string }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#C43914] px-6 select-none"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.16),transparent_60%)]"
      />

      <span className="sr-only">{label}</span>

      <div className="relative flex flex-col items-center">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl bg-white p-2.5 shadow-[0_24px_60px_-14px_rgba(67,19,13,0.55)] sm:h-28 sm:w-28">
          {!imgError ? (
            <img
              src={publicAsset('assets/images/logo.png')}
              alt="TeachMe"
              width={112}
              height={112}
              decoding="sync"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full rounded-2xl object-contain"
            />
          ) : (
            <span className="font-display text-2xl font-bold tracking-tight text-[#C43914]">
              TM
            </span>
          )}
        </div>

        <div aria-hidden="true" className="mt-10 w-[min(22rem,78vw)]">
          <div className="relative mb-1.5 h-10 w-full">
            <div className="teachme-walk-across absolute inset-y-0 left-0 w-full">
              <div className="teachme-child-bob inline-flex h-10 w-9 items-end justify-center">
                <svg
                  viewBox="0 0 36 40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-9 w-8 drop-shadow-[0_4px_10px_rgba(67,19,13,0.35)]"
                >
                  {/* Backpack */}
                  <rect x="6" y="15" width="7" height="11" rx="3" fill="#FDE8E1" />
                  {/* Head */}
                  <circle cx="19" cy="8.5" r="4.5" fill="#FFFFFF" />
                  {/* Torso */}
                  <rect x="13.5" y="14" width="9" height="12" rx="4.5" fill="#FFFFFF" />
                  {/* Back arm */}
                  <path
                    d="M15 16L11 22"
                    stroke="#FDE8E1"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    className="teachme-stride-back origin-[15px_16px]"
                  />
                  {/* Front arm */}
                  <path
                    d="M21 16L26 21"
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    className="teachme-stride-front origin-[21px_16px]"
                  />
                  {/* Back leg */}
                  <path
                    d="M16 25L12 36"
                    stroke="#FDE8E1"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="teachme-stride-back origin-[16px_25px]"
                  />
                  {/* Front leg */}
                  <path
                    d="M20 25L25 36"
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="teachme-stride-front origin-[20px_25px]"
                  />
                </svg>
              </div>
            </div>

            {/* Finish Flag */}
            <div className="absolute right-0 bottom-0 flex h-9 w-7 items-end justify-end">
              <svg
                viewBox="0 0 28 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-9 w-7"
              >
                <rect x="20" y="5" width="2.6" height="31" rx="1.3" fill="#FFFFFF" />
                <path
                  d="M20.5 6.5L5 10.8L20.5 16.5V6.5Z"
                  fill="#FFFFFF"
                  fillOpacity="0.95"
                />
                <circle cx="21.3" cy="5" r="2.2" fill="#FDE8E1" />
              </svg>
            </div>
          </div>

          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div className="teachme-progress-fill h-full w-full origin-left rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.65)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
