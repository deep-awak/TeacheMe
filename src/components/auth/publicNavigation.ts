import type { PublicPage } from '@/types/navigation';

const rawBase = import.meta.env.BASE_URL || '/';
const normalizedBase = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');

export function stripBasePath(pathname: string): string {
  if (normalizedBase && pathname.startsWith(normalizedBase)) {
    const rest = pathname.slice(normalizedBase.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

export function withBasePath(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return normalizedBase ? `${normalizedBase}${clean}` : clean;
}

export const courseIdFromPath = (pathname: string): string | null =>
  stripBasePath(pathname).match(/^\/cours\/([^/]+)\/?$/)?.[1] ?? null;

export const pageFromPath = (pathname: string): PublicPage => {
  const path = stripBasePath(pathname).replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/index.html') return 'home';
  if (path === '/cours') return 'catalog';
  if (path === '/evenements') return 'events';
  if (path === '/actualites') return 'actualites';
  if (courseIdFromPath(path)) return 'course';
  if (path === '/conditions' || path === '/conditions-utilisation') return 'conditions';
  if (path === '/confidentialite' || path === '/politique-de-confidentialite') return 'confidentialite';
  if (path === '/mentions-legales') return 'mentions-legales';
  if (path === '/regles') return 'regles';
  return 'not-found';
};

export const pathForPage = (page: PublicPage) => {
  if (page === 'conditions') return '/conditions';
  if (page === 'confidentialite') return '/confidentialite';
  if (page === 'mentions-legales') return '/mentions-legales';
  if (page === 'regles') return '/regles';
  if (page === 'actualites') return '/actualites';
  if (page === 'catalog') return '/cours';
  if (page === 'events') return '/evenements';
  if (page === 'not-found') return '/404';
  return '/';
};
