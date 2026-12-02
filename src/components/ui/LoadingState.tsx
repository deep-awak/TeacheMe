import { LoaderCircle } from 'lucide-react';
import type { LoadingStateProps } from '@/types/components';

export function LoadingState({ label = 'Chargement...', compact = false }: LoadingStateProps) {
  return (
    <div
      className={`flex items-center justify-center gap-3 text-sm text-[#525C6E] ${
        compact ? 'min-h-24' : 'min-h-64'
      }`}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle className="h-5 w-5 animate-spin text-[#C43914]" />
      <span>{label}</span>
    </div>
  );
}
