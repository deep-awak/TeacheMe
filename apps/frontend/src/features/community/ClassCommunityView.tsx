import { useCallback, useEffect, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, BookOpen, CheckCircle2, LoaderCircle, MessageCircle, RefreshCw, Send, ShieldCheck, UsersRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { CommunityPostCard } from '@/features/community/CommunityPostCard';
import { ElectionCard } from '@/features/community/ElectionCard';
import { GlobalPublicationCard } from '@/features/community/GlobalPublicationCard';
import { useCommunityActions } from '@/features/community/useCommunityActions';
import { ClassProgramView } from '@/features/community/ClassProgramView';
import { MinistryNewsPanel } from '@/features/community/MinistryNewsPanel';
import { queryKeys } from '@/lib/queryKeys';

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
    return <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#525C6E]"><LoaderCircle className="h-5 w-5 animate-spin text-[#C43914]" />Chargement des actualités de la classe…</div>;
  }
  if (error && !community) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#F3CFC4] bg-white p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-[#C43914]" />
        <p className="mt-3 text-sm text-[#525C6E]">{error}</p>
        <button type="button" onClick={() => void refresh(true)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C43914] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A82E0E]"><RefreshCw className="h-4 w-4" />Réessayer</button>
      </section>
    );
  }
  if (!community) return null;

  const groupName = currentGroup ? `Groupe ${currentGroup.ordinal}` : 'Groupe à venir';
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#8F280F] to-[#C43914] p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Communauté de classe</p>
        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Actualités · {community.classeNom}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-white/90">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5"><UsersRound className="h-4 w-4" />{groupName} · {currentGroup?.memberCount ?? 0}/25 élèves</span>
          {currentGroup?.delegate && <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5"><ShieldCheck className="h-4 w-4" />Délégué : {currentGroup.delegate.nomComplet}</span>}
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">Les actualités, le programme et les ressources sont propres à votre classe et partagés avec chacun de ses groupes.</p>
      </section>
      <nav className="flex gap-2 rounded-xl bg-[#F3F1ED] p-1" aria-label="Espace de classe">
        <button type="button" aria-pressed={section === 'actualites'} onClick={() => setSection('actualites')} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold ${section === 'actualites' ? 'bg-white text-[#A82E0E] shadow-sm' : 'text-[#525C6E]'}`}><MessageCircle className="mr-2 inline h-4 w-4" />Actualités</button>
        <button type="button" aria-pressed={section === 'programme'} onClick={() => setSection('programme')} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold ${section === 'programme' ? 'bg-white text-[#A82E0E] shadow-sm' : 'text-[#525C6E]'}`}><BookOpen className="mr-2 inline h-4 w-4" />Programme scolaire</button>
      </nav>
      {section === 'programme' ? <ClassProgramView /> : (
        <>
          {error && <p role="alert" className="rounded-xl border border-[#F3CFC4] bg-[#FDF2EE] px-4 py-3 text-sm text-[#A82E0E]">{error}</p>}
          {isCurrentDelegate && currentGroup && (
            <form onSubmit={(event) => void actions.handlePost(event)} className="rounded-2xl border border-[#E7E3DD] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF2EE] text-[#C43914]"><ShieldCheck className="h-5 w-5" /></span>
                <div><h3 className="text-sm font-semibold text-[#1E2430]">Publier pour le groupe {currentGroup.ordinal}</h3><p className="text-xs text-[#788296]">Cette actualité sera visible par toute la classe.</p></div>
              </div>
              <label className="sr-only" htmlFor="community-post">Votre actualité</label>
              <textarea id="community-post" rows={3} maxLength={2000} value={postContent} onChange={(event) => setPostContent(event.target.value)} placeholder="Partager une information ou une actualité avec la classe…" className="mt-4 w-full resize-y rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-3 text-sm outline-none transition focus:border-[#C43914] focus:bg-white" />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[#788296]">{postContent.length}/2000</span>
                <button type="submit" disabled={actions.busyAction === 'post' || postContent.trim().length < 2} className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
                  {actions.busyAction === 'post' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Publier
                </button>
              </div>
            </form>
          )}
          {currentElection && (
            <ElectionCard
              election={currentElection} isMyGroup selectedCandidateId={actions.selectedCandidates[currentElection.id] ?? currentElection.candidates[0]?.id ?? ''}
              busy={actions.busyAction === `vote-${currentElection.id}`} now={now}
              onSelectCandidate={(candidateId) => actions.setSelectedCandidates((previous) => ({ ...previous, [currentElection.id]: candidateId }))}
              onVote={(election) => void actions.handleVote(election)}
            />
          )}
          <MinistryNewsPanel />
          {feedItems.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-[#D9D4CC] bg-white px-6 py-12 text-center">
              <MessageCircle className="mx-auto h-9 w-9 text-[#C43914]" />
              <h3 className="mt-3 font-display text-lg font-semibold text-[#1E2430]">Le fil de classe commence ici.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#525C6E]">Les actualités, quiz et événements destinés à votre classe apparaîtront ici, ainsi que les nouvelles des délégués.</p>
            </section>
          ) : (
            <div className="space-y-4">
              {feedItems.map(({ kind, item }) => kind === 'election' ? (
                <ElectionCard key={item.id} election={item} isMyGroup={community.groups.some((group) => group.id === item.groupId && group.isMyGroup)} selectedCandidateId={actions.selectedCandidates[item.id] ?? item.candidates[0]?.id ?? ''} busy={actions.busyAction === `vote-${item.id}`} now={now} onSelectCandidate={(candidateId) => actions.setSelectedCandidates((previous) => ({ ...previous, [item.id]: candidateId }))} onVote={(election) => void actions.handleVote(election)} />
              ) : kind === 'publication' ? (
                <GlobalPublicationCard key={item.id} publication={item} busy={['like', 'comment', 'answer', 'participate'].some((action) => actions.busyAction === `${action}-${item.id}`)} onLike={(id) => void actions.handleLike(id)} onComment={actions.handleComment} onAnswer={actions.handleAnswer} onParticipate={actions.handleParticipate} />
              ) : (
                <CommunityPostCard key={item.id} post={item} busy={actions.busyAction === `like-${item.id}` || actions.busyAction === `comment-${item.id}`} onLike={(id) => void actions.handleLike(id)} onComment={actions.handleComment} />
              ))}
            </div>
          )}
          {communityQuery.hasNextPage && (
            <div className="text-center">
              <button type="button" disabled={communityQuery.isFetchingNextPage} onClick={() => void communityQuery.fetchNextPage()} className="rounded-full border border-[#E7E3DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E] disabled:opacity-60">
                {communityQuery.isFetchingNextPage ? 'Chargement…' : 'Charger plus d’actualités'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
