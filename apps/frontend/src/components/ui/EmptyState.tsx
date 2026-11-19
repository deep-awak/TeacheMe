import { Inbox } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { EmptyStateProps } from '@/types/components';

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="py-4 text-center">
        <Inbox className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 font-display text-lg font-semibold text-foreground">{title}</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">{message}</p>
        {action && <div className="mt-4">{action}</div>}
      </CardContent>
    </Card>
  );
}
