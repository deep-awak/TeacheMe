import type { Course, PublicUser, SchoolClass, StudySession } from '../../../api_teachme/packages/shared/src';
import type { HttpClient } from '@/lib/httpClient';
import type { NavTab, ToastTone } from '@/types/navigation';

export type { NavTab } from '@/types/navigation';

export type ToastMessage = {
  id: string;
  tone: ToastTone;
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
  pendingCourseSelection: { courseId: string; search?: string } | null;
  openCourse: (courseId: string, search?: string) => void;
  clearPendingCourseSelection: () => void;
  liveSession: StudySession | null;
  livePreviewSession: StudySession | null;
  openLiveRoom: (session: StudySession) => void;
  openLivePreview: (session: StudySession) => void;
  closeLiveRoom: () => void;
  closeLivePreview: () => void;
  setUser: (user: PublicUser | null) => void;
  refreshSession: () => Promise<void>;
  refreshClasses: () => Promise<void>;
  publicCourses: Course[];
  publicCoursesCount: number;
  publicCoursesLoading: boolean;
  publicCoursesError: string | null;
  publicCoursesHasMore: boolean;
  loadMorePublicCourses: () => Promise<void>;
  refreshPublicCourses: () => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
};
