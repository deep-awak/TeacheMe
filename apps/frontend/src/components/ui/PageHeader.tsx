import type { PageHeaderProps } from '@/types/components';

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1E2430]">{title}</h1>
        {description && <p className="mt-1 text-sm text-[#525C6E]">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </header>
  );
}
