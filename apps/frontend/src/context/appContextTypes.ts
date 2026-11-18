import type { Course, PublicUser, SchoolClass, StudySession } from '@teachme/shared';
import type { HttpClient } from '../lib/httpClient';

export type NavTab =
  | 'dashboard'
  | 'community'
  | 'courses'
  | 'library'
  | 'sessions'
  | 'bulletins'
  | 'admin'
  | 'profile';

export type ToastMessage = {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
};

export type AppContextValue = {
  http: HttpClient;
  user: PublicUser | null;
  loadingAuth: boolean;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  liveSession: StudySession | null;
  openLiveRoom: (session: StudySession) => void;
  closeLiveRoom: () => void;
  setUser: (user: PublicUser | null) => void;
  refreshSession: () => Promise<void>;
  refreshClasses: () => Promise<void>;
  publicCourses: Course[];
  publicCoursesLoading: boolean;
  publicCoursesError: string | null;
  refreshPublicCourses: () => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
};
