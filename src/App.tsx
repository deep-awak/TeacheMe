import { lazy, Suspense, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { AppProvider, useApp } from '@/context/AppContext';
import { createHttpClient, normalizeApiBaseUrl } from '@/lib/httpClient';
import { authenticatedViewRegistry } from '@/router/viewRegistry';
import { PageLoader } from '@/components/ui';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient } from '@/lib/queryClient';
import { queryPersister } from '@/lib/queryPersister';

const AuthScreen = lazy(async () => {
  const module = await import('@/components/auth/AuthScreen');
  return { default: module.AuthScreen };
});

function TeachMeRouter() {
  const { user, loadingAuth, activeTab } = useApp();

  if (loadingAuth) {
    return <PageLoader />;
  }

  if (!user) {
    return (
      <Suspense fallback={<PageLoader />}>
        <AuthScreen />
      </Suspense>
    );
  }

  return (
    <AppShell fullBleed={activeTab === 'sessions'}>
      <Suspense fallback={<PageLoader />}>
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
  const http = useMemo(
    () => createHttpClient(normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL)),
    [],
  );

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
