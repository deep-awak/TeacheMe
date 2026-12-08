import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { HttpClient } from '@/lib/httpClient';
import type { PublicUser } from '@/shared';
import type { AppContextValue, NavTab, ToastMessage } from '@/context/appContextTypes';
import { queryKeys } from '@/lib/queryKeys';
import { queryClient } from '@/lib/queryClient';
export type { NavTab, ToastMessage } from '@/context/appContextTypes';

const AppContext = createContext<AppContextValue | null>(null);

const SESSION_HINT_KEY = 'teachme-session-active';

function hasSessionHint(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setSessionHint(active: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (active) window.localStorage.setItem(SESSION_HINT_KEY, '1');
    else window.localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function AppProvider({
  http,
  children,
}: {
  http: HttpClient;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const authenticatedUserId = useRef<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(() => hasSessionHint());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [pendingCourseSelection, setPendingCourseSelection] = useState<{ courseId: string; search?: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const classesQuery = useQuery({
    queryKey: queryKeys.classes,
    queryFn: async () => (await http.listClasses()).classes,
    staleTime: 60 * 60 * 1000,
    meta: { persist: true },
  });
  const publicCoursesQuery = useInfiniteQuery({
    queryKey: queryKeys.publicCourses,
    queryFn: async ({ pageParam }) => http.listPublicCourses({ cursor: pageParam, limit: 20 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.courses.hasMore ? lastPage.courses.nextCursor ?? undefined : undefined,
    staleTime: 10 * 60 * 1000,
    meta: { persist: true },
  });
  const classes = classesQuery.data ?? [];
  const publicCourses = publicCoursesQuery.data?.pages.flatMap((page) => page.courses.items) ?? [];
  const publicCoursesCount = publicCoursesQuery.data?.pages[0]?.courses.totalCount ?? 0;
  const loadMorePublicCourses = useCallback(async () => {
    if (publicCoursesQuery.hasNextPage && !publicCoursesQuery.isFetchingNextPage) {
      await publicCoursesQuery.fetchNextPage();
    }
  }, [publicCoursesQuery.fetchNextPage, publicCoursesQuery.hasNextPage, publicCoursesQuery.isFetchingNextPage]);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshClasses = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.classes });
  }, []);

  const refreshPublicCourses = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.publicCourses });
  }, []);

  const setAuthenticatedUser = useCallback((nextUser: PublicUser | null) => {
    if (authenticatedUserId.current !== nextUser?.id) {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] === 'private'
          && (!nextUser || query.queryKey[1] !== nextUser.id),
      });
    }
    authenticatedUserId.current = nextUser?.id ?? null;
    setSessionHint(Boolean(nextUser));
    setUser(nextUser);
  }, []);

  const refreshSession = useCallback(async () => {
    const hadSession = hasSessionHint();
    if (hadSession) {
      setLoadingAuth(true);
    }
    let settled = false;
    const safetyTimer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setLoadingAuth(false);
      }
    }, 1500);
    try {
      const res = await http.me();
      setAuthenticatedUser(res.user);
    } catch {
      if (!settled) setAuthenticatedUser(null);
    } finally {
      window.clearTimeout(safetyTimer);
      if (!settled) {
        settled = true;
        setLoadingAuth(false);
      }
    }
  }, [http, setAuthenticatedUser]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await http.logout();
    setAuthenticatedUser(null);
    setActiveTab('dashboard');
  }, [http, setAuthenticatedUser]);

  const openCourse = useCallback((courseId: string, search?: string) => {
    setPendingCourseSelection({ courseId, ...(search ? { search } : {}) });
    setActiveTab('courses');
  }, []);

  const clearPendingCourseSelection = useCallback(() => {
    setPendingCourseSelection(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      http,
      user,
      loadingAuth,
      classes,
      classesLoading: classesQuery.isPending,
      classesError: classesQuery.error ? 'Impossible de charger les classes.' : null,
      activeTab,
      setActiveTab,
      pendingCourseSelection,
      openCourse,
      clearPendingCourseSelection,
      setUser: setAuthenticatedUser,
      refreshSession,
      refreshClasses,
      publicCourses,
      publicCoursesCount,
      publicCoursesLoading: publicCoursesQuery.isPending,
      publicCoursesError: publicCoursesQuery.error ? 'Impossible de charger les cours publics.' : null,
      publicCoursesHasMore: Boolean(publicCoursesQuery.hasNextPage),
      loadMorePublicCourses,
      refreshPublicCourses,
      logout,
      notify,
    }),
    [
      http,
      user,
      loadingAuth,
      classes,
      classesQuery.isPending,
      classesQuery.error,
      activeTab,
      pendingCourseSelection,
      openCourse,
      clearPendingCourseSelection,
      setAuthenticatedUser,
      refreshSession,
      refreshClasses,
      publicCourses,
      publicCoursesCount,
      publicCoursesQuery.isPending,
      publicCoursesQuery.error,
      publicCoursesQuery.hasNextPage,
      loadMorePublicCourses,
      refreshPublicCourses,
      logout,
      notify,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
        >
          {toasts.map((t) => {
            const palette =
              t.tone === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : t.tone === 'success'
                  ? 'bg-[#FDF2EE] border-[#F3CFC4] text-[#A82E0E]'
                  : 'bg-white border-[#E7E3DD] text-[#1E2430]';
            return (
              <div
                key={t.id}
                className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${palette}`}
              >
                {t.text}
              </div>
            );
          })}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans AppProvider.');
  return ctx;
}
