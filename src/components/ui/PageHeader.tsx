import type { PageHeaderProps } from '@/types/components';

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">{actions}</div>}
    </header>
  );
}
