import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { HttpClient } from '../lib/httpClient';
import type { PublicUser, SchoolClass, StudySession } from '../shared/schemas';

export type NavTab =
  | 'dashboard'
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

type AppContextValue = {
  http: HttpClient;
  user: PublicUser | null;
  loadingAuth: boolean;
  classes: SchoolClass[];
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  liveSession: StudySession | null;
  openLiveRoom: (session: StudySession) => void;
  closeLiveRoom: () => void;
  setUser: (user: PublicUser | null) => void;
  refreshSession: () => Promise<void>;
  refreshClasses: () => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  http,
  children,
}: {
  http: HttpClient;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [liveSession, setLiveSession] = useState<StudySession | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshClasses = useCallback(async () => {
    try {
      const res = await http.listClasses();
      setClasses(res.classes);
    } catch {
      // Ignore if offline during boot
    }
  }, [http]);

  const refreshSession = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const res = await http.me();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [http]);

  useEffect(() => {
    void refreshClasses();
    void refreshSession();
  }, [refreshClasses, refreshSession]);

  const logout = useCallback(async () => {
    await http.logout();
    setUser(null);
    setLiveSession(null);
    setActiveTab('dashboard');
  }, [http]);

  const openLiveRoom = useCallback((session: StudySession) => {
    setLiveSession(session);
  }, []);

  const closeLiveRoom = useCallback(() => {
    setLiveSession(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      http,
      user,
      loadingAuth,
      classes,
      activeTab,
      setActiveTab,
      liveSession,
      openLiveRoom,
      closeLiveRoom,
      setUser,
      refreshSession,
      refreshClasses,
      logout,
      notify,
    }),
    [
      http,
      user,
      loadingAuth,
      classes,
      activeTab,
      liveSession,
      openLiveRoom,
      closeLiveRoom,
      refreshSession,
      refreshClasses,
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
                  ? 'bg-[#ECF7F2] border-[#A7DFC8] text-[#14533C]'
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
