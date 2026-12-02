import type { ReactNode } from 'react';

export type LoadingStateProps = {
  label?: string;
  compact?: boolean;
};

export type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export type EmptyStateProps = {
  title: string;
  message: string;
  action?: ReactNode;
};

export type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

export type PageContainerProps = {
  children: ReactNode;
  className?: string;
};
