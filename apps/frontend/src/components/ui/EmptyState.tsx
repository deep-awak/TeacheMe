import { Inbox } from 'lucide-react';
import type { EmptyStateProps } from '@/types/components';

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <section className="rounded-2xl border border-[#E7E3DD] bg-white p-8 text-center">
      <Inbox className="mx-auto h-8 w-8 text-[#788296]" />
      <h2 className="mt-3 font-display text-lg font-semibold text-[#1E2430]">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-[#525C6E]">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}
