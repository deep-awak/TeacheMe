import type { PublicPage } from '@/types/navigation';

export const courseIdFromPath = (pathname: string): string | null =>
  pathname.match(/^\/cours\/([^/]+)\/?$/)?.[1] ?? null;

export const pageFromPath = (pathname: string): PublicPage => {
  if (pathname === '/cours' || pathname === '/cours/') return 'catalog';
  if (pathname === '/evenements' || pathname === '/evenements/') return 'events';
  if (courseIdFromPath(pathname)) return 'course';
  if (pathname === '/conditions') return 'conditions';
  if (pathname === '/regles') return 'regles';
  return 'home';
};

export const pathForPage = (page: PublicPage) => {
  if (page === 'conditions') return '/conditions';
  if (page === 'regles') return '/regles';
  if (page === 'catalog') return '/cours';
  if (page === 'events') return '/evenements';
  return '/';
};
