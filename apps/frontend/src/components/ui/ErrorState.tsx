import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ErrorStateProps } from '@/types/components';

export function ErrorState({ title = 'Une erreur est survenue', message, onRetry }: ErrorStateProps) {
  return (
    <Card className="mx-auto max-w-2xl border-destructive/30" role="alert">
      <CardContent className="text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-primary" />
        <h2 className="mt-3 font-display font-semibold text-foreground">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        {onRetry && (
          <Button type="button" onClick={onRetry} className="mt-4">
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
