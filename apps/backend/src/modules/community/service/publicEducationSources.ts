import { z } from 'zod';
import { ServiceUnavailableError } from '../../../lib/errors.js';
import type { PublicMinistryNewsItem } from '@teachme/shared';

const wordpressPostSchema = z.object({
  date: z.string().min(1),
  link: z.string().url(),
  title: z.object({ rendered: z.string() }),
});

const wordpressPostsSchema = z.array(wordpressPostSchema);
const MINISTRY_NEWS_URL =
  'https://www.education.gov.mg/wp-json/wp/v2/posts?per_page=5&orderby=date&order=desc&_fields=date,link,title';

function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

export async function fetchMinistryNews(fetcher: typeof fetch = fetch): Promise<PublicMinistryNewsItem[]> {
  let response: Response;
  try {
    response = await fetcher(MINISTRY_NEWS_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ServiceUnavailableError('Les actualités du ministère sont momentanément indisponibles.');
  }
  if (!response.ok) {
    throw new ServiceUnavailableError('Le ministère n’a pas pu fournir ses actualités.');
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ServiceUnavailableError('La réponse des actualités du ministère est illisible.');
  }
  const parsed = wordpressPostsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ServiceUnavailableError('Le format des actualités du ministère est invalide.');
  }
  return parsed.data.flatMap((post) => {
    const url = new URL(post.link);
    if (url.protocol !== 'https:' || url.hostname !== 'www.education.gov.mg') {
      throw new ServiceUnavailableError('Une actualité du ministère contient un lien non fiable.');
    }
    if (!Number.isFinite(Date.parse(post.date))) {
      throw new ServiceUnavailableError('Une actualité du ministère contient une date invalide.');
    }
    const title = plainText(post.title.rendered);
    return title ? [{ title, url: url.toString(), publishedAt: post.date }] : [];
  });
}
