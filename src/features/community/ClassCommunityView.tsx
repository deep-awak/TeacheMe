import { useCallback, useEffect, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, LoaderCircle, MessageCircle, Send, ShieldCheck, UsersRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CommunityPostCard } from '@/features/community/CommunityPostCard';
import { ElectionCard } from '@/features/community/ElectionCard';
import { GlobalPublicationCard } from '@/features/community/GlobalPublicationCard';
import { useCommunityActions } from '@/features/community/useCommunityActions';
import { ClassProgramView } from '@/features/community/ClassProgramView';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  FeedbackAlert,
  LoadingState,
  LoadMoreButton,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';

export function ClassCommunityView() {
  const { http, user, notify } = useApp();
  const queryClient = useQueryClient();
  const communityKey = queryKeys.privateData(user?.id ?? '', 'community');
  const communityQuery = useInfiniteQuery({
    queryKey: communityKey,
    queryFn: async ({ pageParam }) => http.getClassCommunity({ cursor: pageParam, limit: 20 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.community.feed.hasMore ? lastPage.community.feed.nextCursor ?? undefined : undefined,
    enabled: Boolean(user?.id),
    refetchInterval: 15_000,
  });
  const community = communityQuery.data?.pages[0]?.community ?? null;
  const feedItems = communityQuery.data?.pages.flatMap((page) => page.community.feed.items) ?? [];
  const loading = communityQuery.isPending;
  const error = communityQuery.error instanceof HttpApiError
    ? communityQuery.error.message
    : communityQuery.error ? 'Impossible de charger les actualités.' : null;
  const [postContent, setPostContent] = useState('');
  const [now, setNow] = useState(Date.now());
  const [section, setSection] = useState<'actualites' | 'programme'>('actualites');

  const refresh = useCallback(async (_showLoading = false) => {
    await queryClient.invalidateQueries({ queryKey: communityKey });
  }, [communityKey, queryClient]);

  useEffect(() => {
    const clockTimer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      window.clearInterval(clockTimer);
    };
  }, []);

  const actions = useCommunityActions({
    http, notify, community, postContent, setPostContent, refresh,
  });
  const currentGroup = actions.currentGroup;
  const currentElection = community?.currentElection ?? null;
  const isCurrentDelegate = Boolean(currentGroup?.delegate?.id && currentGroup.delegate.id === user?.id);

  if (loading) {
    return <LoadingState label="Chargement des actualités de la classe…" compact />;
  }
  if (error && !community) {
    return <ErrorState message={error} onRetry={() => void refresh(true)} />;
  }
  if (!community) return null;

  const groupName = currentGroup ? `Groupe ${currentGroup.ordinal}` : 'Groupe à venir';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 overflow-x-hidden">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0369A1] to-[#0EA5E9] p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">
          Communauté de classe
        </p>
        <h2 className="mt-2 font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold">
          Actualités · {community.classeNom}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/90">
          <span className="inline-flex items-center gap-2">
            <UsersRound className="h-4 w-4" />
            {groupName} · {currentGroup?.memberCount ?? 0}/25 élèves
          </span>
          {currentGroup?.delegate && (
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Délégué : {currentGroup.delegate.nomComplet}
            </span>
          )}
        </div>
        <p className="mt-4 max-w-2xl text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-white/80">
          Les actualités, le programme et les ressources sont propres à votre classe et partagés avec chacun de ses groupes.
        </p>
      </section>

      <Tabs value={section} onValueChange={(next) => setSection(next as 'actualites' | 'programme')}>
        <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl p-1" aria-label="Espace de classe">
          <TabsTrigger value="actualites" className="rounded-lg font-semibold">
            <MessageCircle className="h-4 w-4" />
            <span>Actualités</span>
          </TabsTrigger>
          <TabsTrigger value="programme" className="rounded-lg font-semibold">
            <BookOpen className="h-4 w-4" />
            <span>Programme scolaire</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {section === 'programme' ? (
        <ClassProgramView />
      ) : (
        <>
          {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}

          {isCurrentDelegate && currentGroup && (
            <Card>
              <CardContent>
                <form onSubmit={(event) => void actions.handlePost(event)} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-[clamp(1.1rem,2vw,1.35rem)] font-semibold text-foreground">
                        Publier pour le groupe {currentGroup.ordinal}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Cette actualité sera visible par toute la classe.
                      </p>
                    </div>
                  </div>
                  <label className="sr-only" htmlFor="community-post">
                    Votre actualité
                  </label>
                  <Textarea
                    id="community-post"
                    rows={3}
                    maxLength={2000}
                    value={postContent}
                    onChange={(event) => setPostContent(event.target.value)}
                    placeholder="Partager une information ou une actualité avec la classe…"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {postContent.length}/2000
                    </span>
                    <Button
                      type="submit"
                      disabled={actions.busyAction === 'post' || postContent.trim().length < 2}
                      className="min-h-12 rounded-xl px-6 py-3"
                    >
                      {actions.busyAction === 'post' ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>Publier</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {currentElection && (
            <ElectionCard
              election={currentElection}
              isMyGroup
              selectedCandidateId={
                actions.selectedCandidates[currentElection.id] ?? currentElection.candidates[0]?.id ?? ''
              }
              busy={actions.busyAction === `vote-${currentElection.id}`}
              now={now}
              onSelectCandidate={(candidateId) =>
                actions.setSelectedCandidates((previous) => ({
                  ...previous,
                  [currentElection.id]: candidateId,
                }))
              }
              onVote={(election) => void actions.handleVote(election)}
            />
          )}

          {feedItems.length === 0 ? (
            <EmptyState
              title="Le fil de classe commence ici."
              message="Les actualités, quiz et événements destinés à votre classe apparaîtront ici, ainsi que les nouvelles des délégués."
            />
          ) : (
            <div className="space-y-4">
              {feedItems.map(({ kind, item }) =>
                kind === 'election' ? (
                  <ElectionCard
                    key={item.id}
                    election={item}
                    isMyGroup={community.groups.some((group) => group.id === item.groupId && group.isMyGroup)}
                    selectedCandidateId={
                      actions.selectedCandidates[item.id] ?? item.candidates[0]?.id ?? ''
                    }
                    busy={actions.busyAction === `vote-${item.id}`}
                    now={now}
                    onSelectCandidate={(candidateId) =>
                      actions.setSelectedCandidates((previous) => ({ ...previous, [item.id]: candidateId }))
                    }
                    onVote={(election) => void actions.handleVote(election)}
                  />
                ) : kind === 'publication' ? (
                  <GlobalPublicationCard
                    key={item.id}
                    publication={item}
                    busy={['like', 'comment', 'answer', 'participate'].some(
                      (action) => actions.busyAction === `${action}-${item.id}`,
                    )}
                    onLike={(id) => void actions.handleLike(id)}
                    onComment={actions.handleComment}
                    onAnswer={actions.handleAnswer}
                    onParticipate={actions.handleParticipate}
                  />
                ) : (
                  <CommunityPostCard
                    key={item.id}
                    post={item}
                    busy={
                      actions.busyAction === `like-${item.id}` ||
                      actions.busyAction === `comment-${item.id}`
                    }
                    onLike={(id) => void actions.handleLike(id)}
                    onComment={actions.handleComment}
                  />
                ),
              )}
            </div>
          )}

          <LoadMoreButton
            hasNextPage={communityQuery.hasNextPage}
            isFetching={communityQuery.isFetchingNextPage}
            onLoadMore={() => void communityQuery.fetchNextPage()}
            label="Charger plus d’actualités"
          />
        </>
      )}
    </div>
  );
}
