import { lazy, Suspense, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { AppProvider, useApp } from '@/context/AppContext';
import { createHttpClient } from '@/lib/httpClient';
import { authenticatedViewRegistry } from '@/router/viewRegistry';
import { LoadingState } from '@/components/ui';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient } from '@/lib/queryClient';
import { queryPersister } from '@/lib/queryPersister';

const LiveRoomView = lazy(async () => {
  const module = await import('@/features/live/LiveRoomView');
  return { default: module.LiveRoomView };
});
const AuthScreen = lazy(async () => {
  const module = await import('@/components/auth/AuthScreen');
  return { default: module.AuthScreen };
});

function TeachMeRouter() {
  const { user, loadingAuth, activeTab, liveSession, livePreviewSession, closeLivePreview } = useApp();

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
    return (
      <Suspense fallback={<LoadingState label="Chargement de TeachMe…" />}>
        <AuthScreen />
      </Suspense>
    );
  }

  const activeLiveSession = liveSession ?? livePreviewSession;
  if (activeLiveSession) {
    return (
      <AppShell fullBleed pageTitle="Sessions d’entraide">
        <Suspense fallback={<LoadingState label="Chargement de la salle Live…" />}>
          <LiveRoomView
            session={activeLiveSession}
            previewMode={!liveSession}
            onClose={closeLivePreview}
          />
        </Suspense>
      </AppShell>
    );
  }

  return (
    <AppShell fullBleed={activeTab === 'sessions'}>
      <Suspense fallback={<LoadingState label="Chargement de l’espace…" />}>
        {(() => {
          if (activeTab === 'community' && user.role === 'SUPERADMIN') return null;
          if (activeTab === 'admin' && user.role !== 'SUPERADMIN') return null;
          if (
            activeTab === 'bulletins'
            && user.role !== 'SUPERADMIN'
            && user.role !== 'ETUDIANT_BENEFICIAIRE'
          ) return null;
          const View = authenticatedViewRegistry[activeTab];
          return <View />;
        })()}
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  const http = useMemo(() => createHttpClient('/api'), []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: 24 * 60 * 60 * 1000,
        buster: 'teachme-public-v3',
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.state.status === 'success' && query.meta?.persist === true,
        },
      }}
    >
      <AppProvider http={http}>
        <TeachMeRouter />
      </AppProvider>
    </PersistQueryClientProvider>
  );
}
