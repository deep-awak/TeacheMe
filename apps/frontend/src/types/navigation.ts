export type NavTab =
  | 'dashboard'
  | 'community'
  | 'messages'
  | 'courses'
  | 'leaderboard'
  | 'library'
  | 'sessions'
  | 'bulletins'
  | 'admin'
  | 'profile';

export type ToastTone = 'success' | 'error' | 'info';

export type PublicPage = 'home' | 'conditions' | 'regles' | 'catalog' | 'course' | 'events';

export type AuthMode = 'login' | 'register' | 'google-setup' | 'first-login';
