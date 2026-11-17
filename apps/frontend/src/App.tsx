import { useMemo } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AdminView } from './features/admin/AdminView';
import { BulletinsView } from './features/bulletins/BulletinsView';
import { CoursesView } from './features/courses/CoursesView';
import { ClassCommunityView } from './features/community/ClassCommunityView';
import { DashboardView } from './features/dashboard/DashboardView';
import { LibraryView } from './features/library/LibraryView';
import { LiveRoomView } from './features/live/LiveRoomView';
import { ProfileView } from './features/profile/ProfileView';
import { SessionsView } from './features/sessions/SessionsView';
import { createHttpClient } from './lib/httpClient';

function TeachMeRouter() {
  const { user, loadingAuth, activeTab, liveSession } = useApp();

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="h-10 w-10 rounded-lg bg-[#C43914] mx-auto animate-pulse" />
          <p className="text-sm text-[#525C6E]">Chargement de TeachMe...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (liveSession) {
    return <LiveRoomView session={liveSession} />;
  }

  return (
    <AppShell>
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'community' && user.role !== 'SUPERADMIN' && <ClassCommunityView />}
      {activeTab === 'courses' && <CoursesView />}
      {activeTab === 'library' && <LibraryView />}
      {activeTab === 'sessions' && <SessionsView />}
      {activeTab === 'bulletins' && <BulletinsView />}
      {activeTab === 'admin' && user.role === 'SUPERADMIN' && <AdminView />}
      {activeTab === 'profile' && <ProfileView />}
    </AppShell>
  );
}

export default function App() {
  const http = useMemo(() => createHttpClient('/api'), []);

  return (
    <AppProvider http={http}>
      <TeachMeRouter />
    </AppProvider>
  );
}
