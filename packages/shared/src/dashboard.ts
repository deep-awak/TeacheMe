import { z } from 'zod';
import type { Course, CourseIllustration } from './courses.js';

export type LeaderboardLeague = 'BRONZE' | 'ARGENT' | 'OR' | 'PLATINE' | 'DIAMANT';

export const CompleteCourseSchema = z.object({
  quizScore: z.number().int().min(0).max(100).optional(),
  minutesSpent: z.number().int().min(1).max(180).optional(),
});

export type CompleteCourseInput = z.infer<typeof CompleteCourseSchema>;

export const LeaderboardQuerySchema = z.object({
  scope: z.enum(['classe', 'global']).optional(),
  classeId: z.string().trim().min(1).optional(),
});

export type LeaderboardQuery = z.infer<typeof LeaderboardQuerySchema>;

export type WeakSubjectInsight = {
  matiere: string;
  averageScore: number | null;
  source: 'BULLETIN' | 'ASSESSMENT' | 'PROGRESSION';
  label: string;
};

export type ContinueLearningItem = {
  id: string;
  courseId: string;
  title: string;
  subject: string;
  classeNom: string;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  estimatedMinutesLeft: number;
  illustration: CourseIllustration;
  videoId?: string;
};

export type RecommendedCourseItem = {
  course: Course;
  reason: string;
  priority: 'WEAK_POINT' | 'CLASS_MATCH';
  weakScore: number | null;
  isCompleted: boolean;
};

export type WeeklyStreakDay = {
  isoDate: string;
  dayShort: string;
  dayNumber: number;
  active: boolean;
  isToday: boolean;
  minutes: number;
  xpEarned: number;
};

export type DashboardInsights = {
  stats: {
    totalXp: number;
    weeklyXp: number;
    league: LeaderboardLeague;
    rank: number | null;
    totalPeers: number;
    streakDays: number;
    goalsCompleted: number;
    inProgressCourses: number;
    completedCourses: number;
  };
  weakSubjects: WeakSubjectInsight[];
  continueLearning: ContinueLearningItem[];
  recommendedCourses: RecommendedCourseItem[];
  weeklyStreak: WeeklyStreakDay[];
  currentWeekLabel: string;
  completedCourseIds: string[];
};

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  nomComplet: string;
  identifiant: string;
  avatarId: number;
  classeId: string | null;
  classeNom: string;
  xp: number;
  weeklyXp: number;
  league: LeaderboardLeague;
  streakDays: number;
  completedLessons: number;
  isCurrentUser: boolean;
  zone: 'PROMOTION' | 'MAINTIEN' | 'RELEGATION';
};

export type LeaderboardResponse = {
  scope: 'classe' | 'global';
  classeNom: string | null;
  currentUser: LeaderboardEntry | null;
  nextLeague: {
    name: LeaderboardLeague;
    minXp: number;
    xpRemaining: number;
  } | null;
  promotionCutoffRank: number;
  entries: LeaderboardEntry[];
};

export type CourseCompletionResult = {
  courseId: string;
  alreadyCompleted: boolean;
  xpEarned: number;
  totalXp: number;
  streakDays: number;
};
