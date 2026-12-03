import { publicAsset } from '@/lib/publicAsset';

export type SeoMetadata = {
  title: string;
  description: string;
  canonicalPath?: string;
};

function updateMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`${selector}[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function applyDocumentSeo(metadata: SeoMetadata): void {
  document.title = metadata.title;
  updateMeta('meta', 'name', 'description', metadata.description);
  updateMeta('meta', 'property', 'og:title', metadata.title);
  updateMeta('meta', 'property', 'og:description', metadata.description);
  updateMeta('meta', 'name', 'twitter:title', metadata.title);
  updateMeta('meta', 'name', 'twitter:description', metadata.description);
  updateMeta(
    'meta',
    'property',
    'og:image',
    new URL(publicAsset('assets/images/logo.png'), window.location.origin).toString(),
  );
  updateMeta(
    'meta',
    'name',
    'twitter:image',
    new URL(publicAsset('assets/images/logo.png'), window.location.origin).toString(),
  );

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const rawPath = metadata.canonicalPath ?? '/';
  const resolvedPath = metadata.canonicalPath
    ? `${base}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`
    : window.location.pathname;
  const fullUrl = new URL(resolvedPath || '/', window.location.origin).toString();
  canonical.setAttribute('href', fullUrl);
  updateMeta('meta', 'property', 'og:url', fullUrl);
}
