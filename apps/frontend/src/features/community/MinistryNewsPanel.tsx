import { useQuery } from '@tanstack/react-query';
import { ExternalLink, LoaderCircle, RefreshCw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FeedbackAlert,
} from '@/components/ui';

export function MinistryNewsPanel() {
  const { http } = useApp();
  const newsQuery = useQuery({
    queryKey: queryKeys.ministryNews,
    queryFn: async () => (await http.getMinistryNews()).news,
    staleTime: 15 * 60 * 1000,
    meta: { persist: true },
  });
  const news = newsQuery.data ?? [];
  const loading = newsQuery.isPending;
  const error = newsQuery.error ? 'Impossible de charger les actualités publiques.' : null;

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="font-display text-base font-semibold">
          Actualités publiques du ministère
        </CardTitle>
        <CardDescription className="text-xs">
          Titres et liens du MEN Madagascar. Ces articles ne sont pas nécessairement des événements.
        </CardDescription>
        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => void newsQuery.refetch()}
            disabled={newsQuery.isFetching}
            aria-label="Actualiser les actualités du ministère"
            className="text-accent-foreground hover:bg-accent"
          >
            {newsQuery.isFetching ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-3">
        {error && newsQuery.data && (
          <FeedbackAlert tone="error">Actualisation impossible : {error}</FeedbackAlert>
        )}
        {error && !newsQuery.data ? (
          <FeedbackAlert tone="error">{error}</FeedbackAlert>
        ) : loading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : news.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune actualité publiée.</p>
        ) : (
          <ul className="divide-y divide-border">
            {news.map((item) => (
              <li key={item.url} className="py-3 first:pt-0 last:pb-0">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-2 text-sm font-semibold text-accent-foreground hover:underline"
                >
                  <span>{item.title}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                </a>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.publishedAt).toLocaleDateString('fr-FR')}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">
          Source :{' '}
          <a className="underline" href="https://www.education.gov.mg/" target="_blank" rel="noreferrer">
            education.gov.mg
          </a>
        </p>
      </CardContent>
    </Card>
  );
}
