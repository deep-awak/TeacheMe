import type React from 'react';
import type { NavTab } from '@/context/AppContext';

export type NavItem = {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
};

export const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Tableau de bord',
  community: 'Actualités de la classe',
  messages: 'Messagerie',
  courses: 'Cours & Classes',
  leaderboard: 'Classement & Ligues',
  library: 'Bibliothèque privée',
  sessions: 'Sessions d’entraide',
  bulletins: 'Bulletins scolaires',
  admin: 'Administration ONG',
  profile: 'Mon profil',
};
