import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from 'cn';

type StatCardProps = {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  description?: string;
  tone?: 'default' | 'brand';
  onClick?: () => void;
  className?: string;
};

export function StatCard({
  label,
  value,
  icon: Icon,
  description,
  tone = 'default',
  onClick,
  className,
}: StatCardProps) {
  const isInteractive = Boolean(onClick);
  const content = (
    <Card
      size="sm"
      className={cn(
        'h-full transition-colors',
        isInteractive && 'hover:border-primary/40',
        className,
      )}
    >
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{label}</span>
          {Icon && (
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                tone === 'brand' ? 'text-primary' : 'text-muted-foreground',
              )}
            />
          )}
        </div>
        <p
          className={cn(
            'font-display text-2xl font-bold tabular-nums',
            tone === 'brand' ? 'text-primary' : 'text-foreground',
          )}
        >
          {value}
        </p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </CardContent>
    </Card>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left">
        {content}
      </button>
    );
  }
  return content;
}
