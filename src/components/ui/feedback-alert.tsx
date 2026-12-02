import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from 'cn';

type FeedbackAlertProps = {
  tone?: 'error' | 'success' | 'info';
  children: ReactNode;
  className?: string;
};

export function FeedbackAlert({ tone = 'error', children, className }: FeedbackAlertProps) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <Alert
      variant={tone === 'error' ? 'destructive' : 'default'}
      className={cn(
        'rounded-xl px-4 py-3',
        tone === 'error' && 'border-destructive/30 bg-destructive/5 text-destructive',
        tone === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-900',
        tone === 'info' && 'border-border bg-muted/60 text-foreground',
        className,
      )}
    >
      <Icon className="h-4 w-4" />
      <AlertDescription className="text-sm text-current">{children}</AlertDescription>
    </Alert>
  );
}
