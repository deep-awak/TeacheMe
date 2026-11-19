import type { PageContainerProps } from '@/types/components';

export function PageContainer({ children, className = '' }: PageContainerProps) {
  return <main className={`mx-auto w-full max-w-6xl ${className}`}>{children}</main>;
}
