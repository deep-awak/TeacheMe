import { useCallback, useEffect } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import type { EventProposal, GlobalPublication, PublicUser } from '../../../../api_teachme/packages/shared/src';
import { queryKeys } from '@/lib/queryKeys';

export function useAdminData(userSearch: string) {
  const { http, notify, user } = useApp();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';
  const usersQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(userId, 'admin-users', 'students', userSearch.trim()),
    queryFn: async ({ pageParam }) => (await http.listAdminUsers({
      ...(userSearch.trim() ? { search: userSearch.trim() } : {}),
      cursor: pageParam,
      limit: 50,
    })).users,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
    enabled: Boolean(userId),
  });
  const pendingUsersQuery = useInfiniteQuery({
    queryKey: queryKeys.privateData(userId, 'admin-users', 'pending'),
    queryFn: async ({ pageParam }) => (await http.listAdminUsers({
      statut: 'EN_ATTENTE',
      cursor: pageParam,
      limit: 50,
    })).users,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
    enabled: Boolean(userId),
  });
  const proposalsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'event-proposals'),
    queryFn: async () => (await http.listEventProposals()).proposals,
    enabled: Boolean(userId),
  });
  const publicationsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'admin-publications'),
    queryFn: async () => (await http.listAdminPublications()).publications,
    enabled: Boolean(userId),
  });
  const demoQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'demo-overview'),
    queryFn: () => http.getDemoOverview(),
    enabled: Boolean(userId),
  });

  const loadUsers = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'admin-users') });
  }, [queryClient, userId]);
  const loadEventProposals = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'event-proposals') });
  }, [queryClient, userId]);
  const loadPublications = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'admin-publications') });
  }, [queryClient, userId]);
  const loadDemoOverview = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'demo-overview') });
  }, [queryClient, userId]);

  useEffect(() => {
    const errors = [
      [usersQuery.error, 'Erreur de chargement des comptes.'],
      [pendingUsersQuery.error, 'Erreur de chargement des comptes en attente.'],
      [proposalsQuery.error, 'Erreur de chargement des propositions.'],
      [publicationsQuery.error, 'Erreur de chargement des publications.'],
      [demoQuery.error, 'Impossible de charger les commandes de démonstration.'],
    ] as const;
    for (const [error, fallback] of errors) {
      if (error) notify(error instanceof HttpApiError ? error.message : fallback, 'error');
    }
  }, [demoQuery.error, notify, pendingUsersQuery.error, proposalsQuery.error, publicationsQuery.error, usersQuery.error]);

  const users = usersQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const pendingUsers = pendingUsersQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const eventProposals = proposalsQuery.data ?? [] as EventProposal[];
  const publications = publicationsQuery.data ?? [] as GlobalPublication[];

  return {
    http, notify, users, loading: usersQuery.isPending || pendingUsersQuery.isPending, eventProposals,
    eventProposalsLoading: proposalsQuery.isPending,
    publications, publicationsLoading: publicationsQuery.isPending,
    demoOverview: demoQuery.data, loadUsers,
    pendingUsers, usersCount: usersQuery.data?.pages[0]?.totalCount ?? 0,
    pendingUsersCount: pendingUsersQuery.data?.pages[0]?.totalCount ?? 0,
    usersHasMore: Boolean(usersQuery.hasNextPage),
    pendingUsersHasMore: Boolean(pendingUsersQuery.hasNextPage),
    loadMoreUsers: () => usersQuery.fetchNextPage(),
    loadMorePendingUsers: () => pendingUsersQuery.fetchNextPage(),
    loadEventProposals, loadPublications, loadDemoOverview,
  };
}
