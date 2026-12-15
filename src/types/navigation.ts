export type NavTab =
  | 'dashboard'
  | 'community'
  | 'courses'
  | 'leaderboard'
  | 'library'
  | 'sessions'
  | 'bulletins'
  | 'admin'
  | 'profile';

export type ToastTone = 'success' | 'error' | 'info';

export type PublicPage =
  | 'home'
  | 'conditions'
  | 'confidentialite'
  | 'mentions-legales'
  | 'regles'
  | 'actualites'
  | 'catalog'
  | 'course'
  | 'events'
  | 'not-found';

export type AuthMode = 'login' | 'register' | 'google-setup' | 'first-login';
