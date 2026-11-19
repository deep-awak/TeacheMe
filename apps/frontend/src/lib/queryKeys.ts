export const queryKeys = {
  classes: ['classes'] as const,
  publicCourses: ['public', 'courses'] as const,
  ministryNews: ['public', 'ministry-news'] as const,
  privateRoot: (userId: string) => ['private', userId] as const,
  privateData: (userId: string, resource: string, ...params: unknown[]) =>
    ['private', userId, resource, ...params] as const,
};
