import { Suspense, useEffect, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppProvider, useApp } from '@/context/AppContext';
import { createHttpClient, normalizeApiBaseUrl } from '@/lib/httpClient';
import { authenticatedViewRegistry } from '@/router/viewRegistry';
import { PageLoader } from '@/components/ui';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient } from '@/lib/queryClient';
import { queryPersister } from '@/lib/queryPersister';

declare global {
  interface Window {
    __TM_BOOT_START__?: number;
  }
}

const BOOT_REVEAL_MS = 4300;
const BOOT_FADE_MS = 700;

function TeachMeRouter() {
  const { user, loadingAuth, activeTab } = useApp();

  useEffect(() => {
    if (loadingAuth) return;
    const splash = document.getElementById('tm-boot-splash');
    if (!splash) return;

    const prefersReduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = window.__TM_BOOT_START__ ?? performance.now();
    const elapsed = Math.max(0, performance.now() - start);
    const remainingReveal = prefersReduced ? 0 : Math.max(0, BOOT_REVEAL_MS - elapsed);

    let removeTimer: number | undefined;
    const fadeTimer = window.setTimeout(() => {
      splash.classList.add('tm-boot-leaving');
      removeTimer = window.setTimeout(() => {
        splash.remove();
      }, prefersReduced ? 150 : BOOT_FADE_MS);
    }, remainingReveal);

    return () => {
      window.clearTimeout(fadeTimer);
      if (removeTimer !== undefined) window.clearTimeout(removeTimer);
    };
  }, [loadingAuth]);

  if (loadingAuth) {
    return <PageLoader />;
  }

  if (!user) {
    return <AuthScreen />;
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
