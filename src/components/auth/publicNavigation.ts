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
  const path = stripBasePath(pathname);
  if (path === '/cours' || path === '/cours/') return 'catalog';
  if (path === '/evenements' || path === '/evenements/') return 'events';
  if (courseIdFromPath(path)) return 'course';
  if (path === '/conditions') return 'conditions';
  if (path === '/regles') return 'regles';
  return 'home';
};

export const pathForPage = (page: PublicPage) => {
  if (page === 'conditions') return '/conditions';
  if (page === 'regles') return '/regles';
  if (page === 'catalog') return '/cours';
  if (page === 'events') return '/evenements';
  return '/';
};
