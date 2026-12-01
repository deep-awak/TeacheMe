import { lazy, type ComponentType } from 'react';
import type { NavTab } from '@/types/navigation';

export type AuthenticatedViewProps = Record<string, never>;

export const authenticatedViewRegistry: Record<NavTab, ComponentType<AuthenticatedViewProps>> = {
  dashboard: lazy(async () => {
    const module = await import('@/features/dashboard/DashboardView');
    return { default: module.DashboardView };
  }),
  community: lazy(async () => {
    const module = await import('@/features/community/ClassCommunityView');
    return { default: module.ClassCommunityView };
  }),
  messages: lazy(async () => {
    const module = await import('@/features/messages/MessagesView');
    return { default: module.MessagesView };
  }),
  courses: lazy(async () => {
    const module = await import('@/features/courses/CoursesView');
    return { default: module.CoursesView };
  }),
  leaderboard: lazy(async () => {
    const module = await import('@/features/leaderboard/LeaderboardView');
    return { default: module.LeaderboardView };
  }),
  library: lazy(async () => {
    const module = await import('@/features/library/LibraryView');
    return { default: module.LibraryView };
  }),
  sessions: lazy(async () => {
    const module = await import('@/features/sessions/SessionsView');
    return { default: module.SessionsView };
  }),
  bulletins: lazy(async () => {
    const module = await import('@/features/bulletins/BulletinsView');
    return { default: module.BulletinsView };
  }),
  admin: lazy(async () => {
    const module = await import('@/features/admin/AdminView');
    return { default: module.AdminView };
  }),
  profile: lazy(async () => {
    const module = await import('@/features/profile/ProfileView');
    return { default: module.ProfileView };
  }),
};
