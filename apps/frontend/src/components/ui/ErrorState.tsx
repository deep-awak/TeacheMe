import { AlertCircle, RefreshCw } from 'lucide-react';
import type { ErrorStateProps } from '@/types/components';

export function ErrorState({ title = 'Une erreur est survenue', message, onRetry }: ErrorStateProps) {
  return (
    <section
      className="mx-auto max-w-2xl rounded-2xl border border-[#F3CFC4] bg-white p-6 text-center"
      role="alert"
    >
      <AlertCircle className="mx-auto h-8 w-8 text-[#C43914]" />
      <h2 className="mt-3 font-display font-semibold text-[#1E2430]">{title}</h2>
      <p className="mt-2 text-sm text-[#525C6E]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A82E0E]"
        >
          <RefreshCw className="h-4 w-4" />
          Réessayer
        </button>
      )}
    </section>
  );
}
