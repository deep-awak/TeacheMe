import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, LoaderCircle, RefreshCw } from 'lucide-react';
import type { PublicMinistryNewsItem } from '@teachme/shared';
import { useApp } from '../../context/AppContext';

export function MinistryNewsPanel() {
  const { http } = useApp();
  const [news, setNews] = useState<PublicMinistryNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    setLoading(true);
    try {
      setNews((await http.getMinistryNews()).news);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Les actualités du ministère ne sont pas disponibles.');
    } finally {
      setLoading(false);
    }
  }, [http]);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  return (
    <section className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1E2430]">Actualités publiques du ministère</h3>
          <p className="mt-1 text-xs text-[#788296]">Titres et liens du MEN Madagascar. Ces articles ne sont pas nécessairement des événements.</p>
        </div>
        <button type="button" onClick={() => void loadNews()} disabled={loading} aria-label="Actualiser les actualités du ministère" className="rounded-lg p-2 text-[#A82E0E] hover:bg-[#FDF2EE] disabled:opacity-50">
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[#A82E0E]">{error}</p>
      ) : loading ? (
        <p className="mt-3 text-sm text-[#788296]">Chargement…</p>
      ) : news.length === 0 ? (
        <p className="mt-3 text-sm text-[#788296]">Aucune actualité publiée.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#EEEAE5]">
          {news.map((item) => (
            <li key={item.url} className="py-3 first:pt-0 last:pb-0">
              <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 text-sm font-semibold text-[#A82E0E] hover:underline">
                <span>{item.title}</span><ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              </a>
              <p className="mt-1 text-xs text-[#788296]">{new Date(item.publishedAt).toLocaleDateString('fr-FR')}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-[#788296]">Source : <a className="underline" href="https://www.education.gov.mg/" target="_blank" rel="noreferrer">education.gov.mg</a></p>
    </section>
  );
}
