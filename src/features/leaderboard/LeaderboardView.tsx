import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUp,
  Award,
  BookOpen,
  Crown,
  Flame,
  Medal,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { LeaderboardEntry, LeaderboardLeague } from '@/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  FeedbackAlert,
  NativeSelect,
  ProfileAvatar,
} from '@/components/ui';

const LEAGUES: Array<{
  id: LeaderboardLeague;
  label: string;
  minXp: number;
  shieldBg: string;
  shieldBorder: string;
  shieldText: string;
}> = [
    {
      id: 'BRONZE',
      label: 'Bronze',
      minXp: 0,
      shieldBg: 'bg-[#FBF3EB]',
      shieldBorder: 'border-[#D99B66]',
      shieldText: 'text-[#8C4F1F]',
    },
    {
      id: 'ARGENT',
      label: 'Argent',
      minXp: 250,
      shieldBg: 'bg-[#F3F5F8]',
      shieldBorder: 'border-[#94A3B8]',
      shieldText: 'text-[#475569]',
    },
    {
      id: 'OR',
      label: 'Or',
      minXp: 600,
      shieldBg: 'bg-[#FEF9E7]',
      shieldBorder: 'border-[#EAB308]',
      shieldText: 'text-[#A16207]',
    },
    {
      id: 'PLATINE',
      label: 'Platine',
      minXp: 1200,
      shieldBg: 'bg-[#ECFDF5]',
      shieldBorder: 'border-[#14B8A6]',
      shieldText: 'text-[#0F766E]',
    },
    {
      id: 'DIAMANT',
      label: 'Diamant',
      minXp: 2500,
      shieldBg: 'bg-[#EFF6FF]',
      shieldBorder: 'border-[#3B82F6]',
      shieldText: 'text-[#1D4ED8]',
    },
  ];

function PodiumCard({
  entry,
  place,
}: {
  entry: LeaderboardEntry;
  place: 1 | 2 | 3;
}) {
  const isFirst = place === 1;
  const medalAccent =
    place === 1
      ? 'border-[#EAB308] bg-[#FEFCE8]'
      : place === 2
        ? 'border-[#94A3B8]/60 bg-[#F8FAFC]'
        : 'border-[#D99B66]/60 bg-[#FBF6F1]';

  return (
    <div
      className={`flex flex-col items-center rounded-2xl border p-5 text-center transition-all ${medalAccent} ${isFirst ? 'md:-translate-y-2 shadow-sm' : ''
        } ${entry.isCurrentUser ? 'ring-2 ring-primary/40' : ''}`}
    >
      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {isFirst ? (
          <Crown className="h-4 w-4 text-[#D97706]" />
        ) : (
          <Medal className="h-4 w-4 text-muted-foreground" />
        )}
        <span>{place === 1 ? '1re place' : `${place}e place`}</span>
      </div>

      <ProfileAvatar avatarId={entry.avatarId} name={entry.nomComplet} size="lg" />

      <p className="mt-3 max-w-full truncate font-display text-sm font-bold text-foreground">
        {entry.nomComplet}
        {entry.isCurrentUser ? ' (Vous)' : ''}
      </p>
      <p className="text-xs text-muted-foreground">{entry.classeNom}</p>

      <div className="mt-3 flex items-center gap-3 text-xs font-semibold tabular-nums">
        <span className="inline-flex items-center gap-1 text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          {entry.weeklyXp} XP
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="inline-flex items-center gap-1 text-foreground">
          <Flame className="h-3.5 w-3.5 text-[#D97706]" />
          {entry.streakDays} j
        </span>
      </div>
    </div>
  );
}

export function LeaderboardView() {
  const { http, user, classes, setActiveTab } = useApp();
  const [scope, setScope] = useState<'classe' | 'global'>(
    user?.role === 'SUPERADMIN' ? 'global' : 'classe',
  );
  const [selectedClasseId, setSelectedClasseId] = useState('');

  const leaderboardQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'leaderboard', scope, selectedClasseId),
    queryFn: async () =>
      (
        await http.getLeaderboard({
          scope,
          ...(user?.role === 'SUPERADMIN' && selectedClasseId ? { classeId: selectedClasseId } : {}),
        })
      ).leaderboard,
    enabled: Boolean(user?.id),
  });

  if (!user) return null;

  const data = leaderboardQuery.data;
  const entries = data?.entries ?? [];
  const currentUser = data?.currentUser ?? null;
  const activeLeagueId: LeaderboardLeague = currentUser?.league ?? 'BRONZE';
  const activeLeagueIndex = LEAGUES.findIndex((tier) => tier.id === activeLeagueId);

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];
  const promotionCutoff = data?.promotionCutoffRank ?? 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Trophy className="h-4 w-4" />
            <span>
              {user.role === 'SUPERADMIN' ? 'Classement des élèves' : 'Classement hebdomadaire'} ·{' '}
              {data?.classeNom ?? 'Toutes les classes'}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            {user.role === 'SUPERADMIN'
              ? 'Progression des élèves'
              : `Ligue ${LEAGUES[activeLeagueIndex]?.label ?? 'Bronze'}`}
          </h2>
          {user.role !== 'SUPERADMIN' && (
            <p className="text-xs text-muted-foreground">
              {data?.nextLeague ? (
                <>
                  Encore <strong className="text-foreground tabular-nums">{data.nextLeague.xpRemaining} XP</strong> pour atteindre la{' '}
                  <strong className="text-primary">Ligue {LEAGUES.find((l) => l.id === data.nextLeague?.name)?.label}</strong>.
                </>
              ) : (
                'Vous avez atteint la plus haute ligue de TeachMe.'
              )}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role !== 'SUPERADMIN' && user.classeId && (
            <div className="inline-flex rounded-xl border border-border bg-background p-1">
              <button
                type="button"
                onClick={() => setScope('classe')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${scope === 'classe'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                Ma classe
              </button>
              <button
                type="button"
                onClick={() => setScope('global')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${scope === 'global'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                Toutes les classes
              </button>
            </div>
          )}

          {user.role === 'SUPERADMIN' && (
            <NativeSelect
              value={selectedClasseId}
              onChange={(event) => {
                setSelectedClasseId(event.target.value);
                setScope(event.target.value ? 'classe' : 'global');
              }}
              aria-label="Filtrer le classement par classe"
              className="h-9 bg-background text-xs"
            >
              <option value="">Toutes les classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom} · {c.niveau}
                </option>
              ))}
            </NativeSelect>
          )}

          {user.role !== 'SUPERADMIN' && (
            <Button type="button" onClick={() => setActiveTab('courses')} className="whitespace-nowrap shrink-0">
              <BookOpen className="h-4 w-4" />
              <span>Gagner des XP</span>
            </Button>
          )}
        </div>
      </section>

      {leaderboardQuery.error && (
        <FeedbackAlert tone="error">
          {leaderboardQuery.error instanceof HttpApiError
            ? leaderboardQuery.error.message
            : 'Impossible de charger le classement.'}
        </FeedbackAlert>
      )}

      {user.role !== 'SUPERADMIN' && (
      <section aria-label="Ligues de progression" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {LEAGUES.map((league, idx) => {
            const isCurrent = league.id === activeLeagueId;
            const isUnlocked = idx <= activeLeagueIndex;
            return (
              <div
                key={league.id}
                className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${isCurrent
                  ? `${league.shieldBg} ${league.shieldBorder} shadow-sm`
                  : isUnlocked
                    ? 'border-border bg-background/70'
                    : 'border-border/60 bg-background/40 opacity-55'
                  }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${league.shieldBg} ${league.shieldBorder} ${league.shieldText}`}
                >
                  <Shield className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold text-foreground">
                    {league.label}
                  </p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    {isCurrent ? 'Ligue actuelle' : `${league.minXp}+ XP`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {!leaderboardQuery.isPending && entries.length >= 2 && (
        <section className="grid gap-4 md:grid-cols-3 md:items-end">
          <div className="order-2 md:order-1">
            {second && <PodiumCard entry={second} place={2} />}
          </div>
          <div className="order-1 md:order-2">
            {first && <PodiumCard entry={first} place={1} />}
          </div>
          <div className="order-3 md:order-3">
            {third ? (
              <PodiumCard entry={third} place={3} />
            ) : (
              <div className="flex h-full min-h-[160px] items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 p-5 text-center text-xs text-muted-foreground">
                Complétez un cours pour décrocher la 3e place du podium.
              </div>
            )}
          </div>
        </section>
      )}

      <Card>
        <CardContent className="p-0">
          {leaderboardQuery.isPending ? (
            <div className="space-y-2 p-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-14 animate-pulse rounded-xl bg-muted/50" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="Aucun étudiant classé"
                message="Validez un cours ou un quiz de programme officiel pour apparaître dans le classement."
              />
            </div>
          ) : (
            <div className="divide-y divide-border">
              {entries.map((entry, idx) => {
                const showPromotionDivider = promotionCutoff > 0 && idx + 1 === promotionCutoff && entries.length > promotionCutoff;
                return (
                  <div key={entry.userId}>
                    <div
                      className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors ${entry.isCurrentUser
                        ? 'border-l-4 border-l-primary bg-[#FDF2EE]'
                        : 'hover:bg-muted/35'
                        }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold tabular-nums ${entry.rank === 1
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : entry.rank === 2
                              ? 'bg-[#E2E8F0] text-[#334155]'
                              : entry.rank === 3
                                ? 'bg-[#FDE6D2] text-[#9A3412]'
                                : 'text-muted-foreground'
                            }`}
                        >
                          {entry.rank}
                        </span>

                        <ProfileAvatar avatarId={entry.avatarId} name={entry.nomComplet} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {entry.nomComplet}
                            {entry.isCurrentUser && (
                              <span className="ml-2 text-xs font-bold text-primary">· Vous</span>
                            )}
                          </p>
                          <p className="truncate text-xs text-muted-foreground tabular-nums">
                            {entry.classeNom} · {entry.completedLessons} leçon{entry.completedLessons > 1 ? 's' : ''} · Total {entry.xp} XP
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-xs tabular-nums">
                        <span className="hidden items-center gap-1 font-medium text-muted-foreground sm:inline-flex">
                          <Flame className="h-3.5 w-3.5 text-[#D97706]" />
                          {entry.streakDays} j
                        </span>
                        <span className="hidden items-center gap-1 font-medium text-muted-foreground md:inline-flex">
                          <Award className="h-3.5 w-3.5 text-primary" />
                          {LEAGUES.find((l) => l.id === entry.league)?.label ?? 'Bronze'}
                        </span>
                        <span className="min-w-[72px] text-right font-display text-sm font-bold text-foreground">
                          {entry.weeklyXp} XP
                        </span>
                      </div>
                    </div>

                    {showPromotionDivider && (
                      <div className="flex items-center justify-center gap-2 bg-emerald-50/90 px-4 py-2 text-xs font-semibold text-emerald-700">
                        <ArrowUp className="h-3.5 w-3.5" />
                        <span>Zone de promotion · Top {promotionCutoff} de la semaine</span>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
