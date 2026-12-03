import type { LoadingStateProps } from '@/types/components';
import { PageLoader } from '@/components/ui/PageLoader';

export function LoadingState({ label = 'Chargement...', compact = false }: LoadingStateProps) {
  if (!compact) {
    return <PageLoader label={label} />;
  }

  return (
    <div
      className="flex min-h-24 w-full items-center justify-center rounded-2xl bg-[#C43914] px-6 py-5"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="w-[min(16rem,72vw)]">
        <div className="relative mb-1 h-7 w-full">
          <div className="teachme-walk-across absolute inset-y-0 left-0 w-full">
            <div className="teachme-child-bob inline-flex h-7 w-6 items-end justify-center">
              <svg viewBox="0 0 36 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-7 w-6">
                <rect x="6" y="15" width="7" height="11" rx="3" fill="#FDE8E1" />
                <circle cx="19" cy="8.5" r="4.5" fill="#FFFFFF" />
                <rect x="13.5" y="14" width="9" height="12" rx="4.5" fill="#FFFFFF" />
                <path d="M16 25L12 36" stroke="#FDE8E1" strokeWidth="3.2" strokeLinecap="round" className="teachme-stride-back origin-[16px_25px]" />
                <path d="M20 25L25 36" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" className="teachme-stride-front origin-[20px_25px]" />
              </svg>
            </div>
          </div>
          <div className="absolute right-0 bottom-0 flex h-7 w-5 items-end justify-end">
            <svg viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-7 w-5">
              <rect x="20" y="5" width="2.6" height="31" rx="1.3" fill="#FFFFFF" />
              <path d="M20.5 6.5L5 10.8L20.5 16.5V6.5Z" fill="#FFFFFF" fillOpacity="0.95" />
            </svg>
          </div>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
          <div className="teachme-progress-fill h-full w-full origin-left rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}
