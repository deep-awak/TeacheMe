import crypto from 'node:crypto';
import type {
  CompleteCourseInput,
  ContinueLearningItem,
  Course,
  CourseCompletionResult,
  CourseIllustration,
  DashboardInsights,
  LeaderboardEntry,
  LeaderboardLeague,
  LeaderboardQuery,
  LeaderboardResponse,
  RecommendedCourseItem,
  WeakSubjectInsight,
  WeeklyStreakDay,
} from '@teachme/shared';
import { currentSchoolYear } from '@teachme/shared';
import { ForbiddenError, NotFoundError } from '@/lib/errors.js';
import type { StoredUser, TeachMeDatabase } from '@/types/database.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';

const LEAGUE_TIERS: Array<{ name: LeaderboardLeague; minXp: number }> = [
  { name: 'BRONZE', minXp: 0 },
  { name: 'ARGENT', minXp: 250 },
  { name: 'OR', minXp: 600 },
  { name: 'PLATINE', minXp: 1200 },
  { name: 'DIAMANT', minXp: 2500 },
];

const WEEK_DAY_LABELS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

function stripAccents(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function normalizeSubjectKey(subject: string): string {
  const clean = stripAccents(subject).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(math|maths|mathematique|mathematiques|kajy)/.test(clean)) return 'mathematiques';
  if (/^(pc|physique|chimie|sciences physiques|physique chimie)/.test(clean)) return 'sciences physiques';
  if (/^(svt|biologie|sciences de la vie|sciences naturelles)/.test(clean)) return 'svt';
  if (/^(fr|francais|lecture|expression)/.test(clean)) return 'francais';
  if (/^(en|anglais|english)/.test(clean)) return 'anglais';
  if (/^(mg|malagasy|malgache|fanazarana|vakiteny|sorakaliana)/.test(clean)) return 'malagasy';
  if (/^(hg|hist|histoire)/.test(clean)) return 'histoire';
  if (/^(geo|geographie)/.test(clean)) return 'geographie';
  if (/^(philo|philosophie)/.test(clean)) return 'philosophie';
  if (/^(eps|education physique)/.test(clean)) return 'eps';
  if (/^(ec|education civique|ffmom)/.test(clean)) return 'education civique';
  if (/^(eco|ses|economie)/.test(clean)) return 'economie';
  return clean;
}

export function resolveLeagueFromXp(xp: number): LeaderboardLeague {
  let league: LeaderboardLeague = 'BRONZE';
  for (const tier of LEAGUE_TIERS) {
    if (xp >= tier.minXp) league = tier.name;
  }
  return league;
}

export function nextLeagueInfo(xp: number): LeaderboardResponse['nextLeague'] {
  const next = LEAGUE_TIERS.find((tier) => tier.minXp > xp);
  if (!next) return null;
  return {
    name: next.name,
    minXp: next.minXp,
    xpRemaining: Math.max(0, next.minXp - xp),
  };
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfIsoWeek(reference: Date): Date {
  const copy = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), reference.getUTCDate()));
  const day = copy.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diff);
  return copy;
}

function computeStreakDays(activeDates: Set<string>, now: Date): number {
  if (activeDates.size === 0) return 0;
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayIso = toIsoDate(cursor);
  if (!activeDates.has(todayIso)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDates.has(toIsoDate(cursor))) return 0;
  }
  let streak = 0;
  while (activeDates.has(toIsoDate(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

type UserLearningMetrics = {
  totalXp: number;
  weeklyXp: number;
  league: LeaderboardLeague;
  streakDays: number;
  completedLessons: number;
  completedCourseIds: Set<string>;
  dailyActivity: Map<string, { minutes: number; xpEarned: number }>;
};

function computeUserMetrics(db: TeachMeDatabase, userId: string, now = new Date()): UserLearningMetrics {
  const weekStart = startOfIsoWeek(now);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  const weekStartMs = weekStart.getTime();
  const weekEndMs = weekEnd.getTime();

  const dailyActivity = new Map<string, { minutes: number; xpEarned: number }>();
  const activeDates = new Set<string>();
  const addActivity = (isoTimestamp: string | null | undefined, minutes: number, xpEarned: number) => {
    if (!isoTimestamp) return;
    const parsed = Date.parse(isoTimestamp);
    if (Number.isNaN(parsed)) return;
    const isoDate = isoTimestamp.slice(0, 10);
    activeDates.add(isoDate);
    const prev = dailyActivity.get(isoDate) ?? { minutes: 0, xpEarned: 0 };
    dailyActivity.set(isoDate, {
      minutes: prev.minutes + minutes,
      xpEarned: prev.xpEarned + xpEarned,
    });
  };

  let totalXp = 0;
  let weeklyXp = 0;
  let completedLessons = 0;
  const completedCourseIds = new Set<string>();

  for (const progress of db.learningProgress) {
    if (progress.userId !== userId) continue;
    totalXp += progress.xp;
    weeklyXp += progress.weeklyXp;
    for (const chapter of progress.chapters) {
      if (chapter.status === 'TERMINE') {
        completedLessons += 1;
        addActivity(chapter.completedAt, 18, chapter.xpEarned || 20);
      }
    }
  }

  for (const completion of db.courseCompletions ?? []) {
    if (completion.userId !== userId) continue;
    completedCourseIds.add(completion.courseId);
    completedLessons += 1;
    totalXp += completion.xpEarned;
    const ts = Date.parse(completion.completedAt);
    if (!Number.isNaN(ts) && ts >= weekStartMs && ts < weekEndMs) {
      weeklyXp += completion.xpEarned;
    }
    addActivity(completion.completedAt, completion.minutesSpent, completion.xpEarned);
  }

  for (const assessment of db.assessments) {
    const attempt = assessment.attempts.find((candidate) => candidate.userId === userId);
    if (!attempt) continue;
    const ratio = assessment.questions.length > 0 ? attempt.score / assessment.questions.length : 0;
    const xp = Math.max(10, Math.round(ratio * 40));
    totalXp += xp;
    const ts = Date.parse(attempt.submittedAt);
    if (!Number.isNaN(ts) && ts >= weekStartMs && ts < weekEndMs) {
      weeklyXp += xp;
    }
    addActivity(attempt.submittedAt, 15, xp);
  }

  for (const session of db.sessions) {
    if (!session.selectionnesIds.includes(userId) && session.animateurId !== userId) continue;
    if (session.statut !== 'TERMINEE' && session.statut !== 'EN_COURS') continue;
    const xp = 15;
    totalXp += xp;
    const ts = Date.parse(session.dateHeure);
    if (!Number.isNaN(ts) && ts >= weekStartMs && ts < weekEndMs) {
      weeklyXp += xp;
    }
    addActivity(session.dateHeure, Math.min(45, session.dureeMinutes), xp);
  }

  return {
    totalXp,
    weeklyXp,
    league: resolveLeagueFromXp(totalXp),
    streakDays: computeStreakDays(activeDates, now),
    completedLessons,
    completedCourseIds,
    dailyActivity,
  };
}

function inferIllustration(course: Course): CourseIllustration {
  if (course.illustration) return course.illustration;
  const text = stripAccents(course.matiere);
  if (/math|kajy|calcul|geometr|algebr/.test(text)) return 'equations';
  if (/physique|chimie|svt|science/.test(text)) return 'mouvement';
  return 'fractions';
}

function parseDurationMinutes(duration?: string): number {
  if (!duration) return 12;
  const parts = duration.split(':').map((part) => Number.parseInt(part, 10));
  if (parts.some((n) => Number.isNaN(n))) return 12;
  if (parts.length === 2) return Math.max(3, parts[0]! + Math.round(parts[1]! / 60));
  if (parts.length === 3) return Math.max(5, parts[0]! * 60 + parts[1]!);
  return 12;
}

export class DashboardLeaderboardService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, encryption, findUserOrThrow, parseBulletinSubjects, assertValidatedAccount } = this.runtime;

    const buildLeaderboardEntries = (
      db: TeachMeDatabase,
      actor: StoredUser,
      scope: 'classe' | 'global',
      requestedClasseId?: string,
    ): LeaderboardResponse => {
      const targetClasseId =
        scope === 'global'
          ? (actor.role === 'SUPERADMIN' && requestedClasseId ? requestedClasseId : null)
          : (actor.role === 'SUPERADMIN' ? (requestedClasseId ?? null) : actor.classeId);

      const peers = db.users.filter((candidate) => {
        if (candidate.role === 'SUPERADMIN' || candidate.statut !== 'VALIDE') return false;
        if (targetClasseId) return candidate.classeId === targetClasseId;
        return true;
      });

      const enriched = peers.map((peer) => {
        const metrics = computeUserMetrics(db, peer.id);
        const cls = peer.classeId ? db.classes.find((c) => c.id === peer.classeId) : undefined;
        let avatarHash = 0;
        for (const character of peer.id) avatarHash = (avatarHash * 31 + character.charCodeAt(0)) | 0;
        return {
          userId: peer.id,
          nomComplet: peer.nomComplet,
          identifiant: peer.identifiant,
          avatarId: peer.avatarId ?? (Math.abs(avatarHash) % 24),
          classeId: peer.classeId,
          classeNom: cls?.nom ?? 'Externe',
          xp: metrics.totalXp,
          weeklyXp: metrics.weeklyXp,
          league: metrics.league,
          streakDays: metrics.streakDays,
          completedLessons: metrics.completedLessons,
          isCurrentUser: peer.id === actor.id,
        };
      });

      enriched.sort((left, right) =>
        right.weeklyXp - left.weeklyXp
        || right.xp - left.xp
        || right.streakDays - left.streakDays
        || left.nomComplet.localeCompare(right.nomComplet, 'fr'),
      );

      const promotionCutoffRank =
        enriched.length >= 10
          ? Math.max(3, Math.ceil(enriched.length * 0.3))
          : enriched.length >= 4
            ? 3
            : enriched.length >= 2
              ? 1
              : 0;
      const relegationStartRank = enriched.length >= 8 ? enriched.length - 1 : enriched.length + 1;

      const entries: LeaderboardEntry[] = enriched.map((entry, index) => {
        const rank = index + 1;
        const zone: LeaderboardEntry['zone'] =
          rank <= promotionCutoffRank
            ? 'PROMOTION'
            : rank >= relegationStartRank
              ? 'RELEGATION'
              : 'MAINTIEN';
        return { ...entry, rank, zone };
      });

      const currentUser = entries.find((entry) => entry.isCurrentUser) ?? null;
      const actorMetrics = computeUserMetrics(db, actor.id);
      const targetClassName = targetClasseId
        ? db.classes.find((c) => c.id === targetClasseId)?.nom ?? null
        : null;

      return {
        scope: targetClasseId ? 'classe' : 'global',
        classeNom: targetClassName,
        currentUser,
        nextLeague: nextLeagueInfo(currentUser?.xp ?? actorMetrics.totalXp),
        promotionCutoffRank,
        entries: entries.slice(0, 50),
      };
    };

    const extractWeakSubjects = (db: TeachMeDatabase, actor: StoredUser): WeakSubjectInsight[] => {
      const subjectScores = new Map<string, { displayName: string; scores: number[]; source: WeakSubjectInsight['source'] }>();

      const ownBulletins = db.bulletins
        .filter((bulletin) => bulletin.etudiantId === actor.id)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

      for (const bulletin of ownBulletins.slice(0, 2)) {
        try {
          const decrypted = JSON.parse(encryption.decrypt(bulletin.encryptedPayload)) as Record<string, unknown>;
          const rawSubjects = decrypted['matieresNotes'];
          if (typeof rawSubjects !== 'string') continue;
          for (const parsed of parseBulletinSubjects(rawSubjects)) {
            const key = normalizeSubjectKey(parsed.name);
            const existing = subjectScores.get(key);
            if (!existing) {
              subjectScores.set(key, { displayName: parsed.name, scores: [parsed.score], source: 'BULLETIN' });
            } else {
              existing.scores.push(parsed.score);
            }
          }
        } catch {
          // Ignore malformed or undecryptable legacy bulletin records gracefully.
        }
      }

      for (const assessment of db.assessments) {
        if (actor.classeId && assessment.classeId !== actor.classeId) continue;
        const attempt = assessment.attempts.find((candidate) => candidate.userId === actor.id);
        if (!attempt || assessment.questions.length === 0) continue;
        const scoreOutOf20 = Math.round((attempt.score / assessment.questions.length) * 200) / 10;
        const key = normalizeSubjectKey(assessment.matiere);
        const existing = subjectScores.get(key);
        if (!existing) {
          subjectScores.set(key, { displayName: assessment.matiere, scores: [scoreOutOf20], source: 'ASSESSMENT' });
        } else {
          existing.scores.push(scoreOutOf20);
        }
      }

      const ranked: WeakSubjectInsight[] = [];
      for (const entry of subjectScores.values()) {
        const average = Math.round((entry.scores.reduce((a, b) => a + b, 0) / entry.scores.length) * 10) / 10;
        if (average < 13) {
          ranked.push({
            matiere: entry.displayName,
            averageScore: average,
            source: entry.source,
            label: `${average.toFixed(1).replace('.', ',')}/20 ${entry.source === 'BULLETIN' ? 'au bulletin' : 'en évaluation'}`,
          });
        }
      }

      ranked.sort((left, right) => (left.averageScore ?? 20) - (right.averageScore ?? 20));
      return ranked.slice(0, 4);
    };

    return {
      async getDashboardInsights(actorId: string): Promise<DashboardInsights> {
        const db = await store.read();
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const now = new Date();
        const metrics = computeUserMetrics(db, actor.id, now);
        const weakSubjects = extractWeakSubjects(db, actor);
        const weakMap = new Map(weakSubjects.map((item, idx) => [normalizeSubjectKey(item.matiere), { item, rank: idx }]));

        const classCourses: Course[] = db.courses
          .filter((course) => (actor.role === 'SUPERADMIN' || !actor.classeId ? true : course.classeId === actor.classeId))
          .map((course) => ({
            ...course,
            anneeScolaire: course.anneeScolaire ?? currentSchoolYear(new Date(course.createdAt)),
            typeRessource: course.typeRessource ?? 'LECON',
            classeNom: db.classes.find((cls) => cls.id === course.classeId)?.nom ?? 'Classe',
          }));

        const bySubject = new Map<string, Course[]>();
        for (const course of classCourses) {
          const groupKey = `${course.classeId}::${course.matiere}`;
          const list = bySubject.get(groupKey) ?? [];
          list.push(course);
          bySubject.set(groupKey, list);
        }

        const subjectProgressList = [...bySubject.values()].map((subjectCourses) => {
          const first = subjectCourses[0]!;
          const completedCount = subjectCourses.filter((c) => metrics.completedCourseIds.has(c.id)).length;
          const nextUnfinished = subjectCourses.find((c) => !metrics.completedCourseIds.has(c.id)) ?? first;
          const weakEntry = weakMap.get(normalizeSubjectKey(first.matiere));
          const progressPercent = Math.round((completedCount / subjectCourses.length) * 100);
          const remainingLessons = Math.max(0, subjectCourses.length - completedCount);
          const estimatedMinutesLeft = Math.max(
            remainingLessons > 0 ? 10 : 0,
            remainingLessons * parseDurationMinutes(nextUnfinished.videoDuration),
          );
          return {
            item: {
              id: `${first.classeId}-${first.matiere}`,
              courseId: nextUnfinished.id,
              title: nextUnfinished.titre,
              subject: first.matiere,
              classeNom: first.classeNom ?? 'Classe',
              completedLessons: completedCount,
              totalLessons: subjectCourses.length,
              progressPercent,
              estimatedMinutesLeft,
              illustration: inferIllustration(first),
              ...(nextUnfinished.videoId ? { videoId: nextUnfinished.videoId } : {}),
            } satisfies ContinueLearningItem,
            inProgress: completedCount > 0 && completedCount < subjectCourses.length,
            isWeak: Boolean(weakEntry),
            weakRank: weakEntry?.rank ?? 99,
            hasVideo: subjectCourses.some((c) => Boolean(c.videoId)),
          };
        });

        subjectProgressList.sort((left, right) => {
          if (left.inProgress !== right.inProgress) return left.inProgress ? -1 : 1;
          if (left.isWeak !== right.isWeak) return left.isWeak ? -1 : 1;
          if (left.weakRank !== right.weakRank) return left.weakRank - right.weakRank;
          if (left.hasVideo !== right.hasVideo) return left.hasVideo ? -1 : 1;
          return right.item.totalLessons - left.item.totalLessons;
        });

        const continueLearning = subjectProgressList.slice(0, 2).map((entry) => entry.item);

        const scoredRecommendations = classCourses.map((course) => {
          const weakMatch = weakMap.get(normalizeSubjectKey(course.matiere));
          const isCompleted = metrics.completedCourseIds.has(course.id);
          let score = 0;
          if (weakMatch) {
            score += 200 - weakMatch.rank * 30;
          }
          if (course.videoId) score += 45;
          if (!isCompleted) score += 25;
          if (course.officialProgramId) score += 10;

          const reason = weakMatch
            ? `Point faible · ${weakMatch.item.label}`
            : `Recommandé · ${course.classeNom ?? 'Votre classe'}`;

          return {
            score,
            recommendation: {
              course,
              reason,
              priority: weakMatch ? 'WEAK_POINT' : 'CLASS_MATCH',
              weakScore: weakMatch?.item.averageScore ?? null,
              isCompleted,
            } satisfies RecommendedCourseItem,
          };
        });

        scoredRecommendations.sort((left, right) =>
          right.score - left.score || right.recommendation.course.createdAt.localeCompare(left.recommendation.course.createdAt),
        );

        const recommendedCourses: RecommendedCourseItem[] = [];
        const subjectCounts = new Map<string, number>();
        for (const entry of scoredRecommendations) {
          if (recommendedCourses.length >= 6) break;
          const key = normalizeSubjectKey(entry.recommendation.course.matiere);
          const count = subjectCounts.get(key) ?? 0;
          if (count >= 2 && scoredRecommendations.length > 8) continue;
          subjectCounts.set(key, count + 1);
          recommendedCourses.push(entry.recommendation);
        }

        const weekStart = startOfIsoWeek(now);
        const todayIso = toIsoDate(now);
        const weeklyStreak: WeeklyStreakDay[] = WEEK_DAY_LABELS.map((dayShort, idx) => {
          const day = new Date(weekStart);
          day.setUTCDate(weekStart.getUTCDate() + idx);
          const isoDate = toIsoDate(day);
          const activity = metrics.dailyActivity.get(isoDate);
          return {
            isoDate,
            dayShort,
            dayNumber: day.getUTCDate(),
            active: Boolean(activity && (activity.xpEarned > 0 || activity.minutes > 0)),
            isToday: isoDate === todayIso,
            minutes: activity?.minutes ?? 0,
            xpEarned: activity?.xpEarned ?? 0,
          };
        });

        const leaderboard = buildLeaderboardEntries(db, actor, 'classe');
        const inProgressCourses = subjectProgressList.filter(
          (entry) => entry.item.completedLessons > 0 && entry.item.completedLessons < entry.item.totalLessons,
        ).length;
        const completedSubjects = subjectProgressList.filter(
          (entry) => entry.item.totalLessons > 0 && entry.item.completedLessons >= entry.item.totalLessons,
        ).length;

        const weekMonthLabel = weekStart.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

        return {
          stats: {
            totalXp: metrics.totalXp,
            weeklyXp: metrics.weeklyXp,
            league: metrics.league,
            rank: leaderboard.currentUser?.rank ?? null,
            totalPeers: leaderboard.entries.length,
            streakDays: metrics.streakDays,
            goalsCompleted: metrics.completedLessons,
            inProgressCourses,
            completedCourses: Math.max(completedSubjects, metrics.completedCourseIds.size),
          },
          weakSubjects,
          continueLearning,
          recommendedCourses,
          weeklyStreak,
          currentWeekLabel: weekMonthLabel.charAt(0).toUpperCase() + weekMonthLabel.slice(1),
          completedCourseIds: [...metrics.completedCourseIds],
        };
      },

      async getLeaderboard(actorId: string, query: LeaderboardQuery = {}): Promise<LeaderboardResponse> {
        const db = await store.read();
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        if (query.classeId && actor.role !== 'SUPERADMIN' && query.classeId !== actor.classeId) {
          throw new ForbiddenError('Vous ne pouvez filtrer que le classement de votre classe ou la vue globale.');
        }

        const scope = query.scope ?? (actor.classeId ? 'classe' : 'global');
        return buildLeaderboardEntries(db, actor, scope, query.classeId);
      },

      async completeCourse(
        actorId: string,
        courseId: string,
        input: CompleteCourseInput = {},
      ): Promise<CourseCompletionResult> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);

          const course = db.courses.find((candidate) => candidate.id === courseId);
          if (!course) {
            throw new NotFoundError('Cours introuvable.');
          }
          if (!course.isPublic && actor.role !== 'SUPERADMIN' && actor.classeId !== course.classeId) {
            throw new ForbiddenError('Vous n’avez pas accès à ce cours.');
          }

          db.courseCompletions ??= [];
          const existing = db.courseCompletions.find(
            (completion) => completion.userId === actor.id && completion.courseId === course.id,
          );
          if (existing) {
            const metrics = computeUserMetrics(db, actor.id);
            return {
              courseId: course.id,
              alreadyCompleted: true,
              xpEarned: 0,
              totalXp: metrics.totalXp,
              streakDays: metrics.streakDays,
            };
          }

          const quizBonus = input.quizScore !== undefined ? Math.round((input.quizScore / 100) * 15) : 0;
          const xpEarned = 20 + quizBonus;
          db.courseCompletions.push({
            id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
            userId: actor.id,
            courseId: course.id,
            ...(input.quizScore !== undefined ? { quizScore: input.quizScore } : {}),
            minutesSpent: input.minutesSpent ?? parseDurationMinutes(course.videoDuration),
            xpEarned,
            completedAt: new Date().toISOString(),
          });

          const metrics = computeUserMetrics(db, actor.id);
          return {
            courseId: course.id,
            alreadyCompleted: false,
            xpEarned,
            totalXp: metrics.totalXp,
            streakDays: metrics.streakDays,
          };
        });
      },
    };
  }
}
