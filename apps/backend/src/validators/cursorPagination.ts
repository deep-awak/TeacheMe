import { z } from 'zod';

export const CursorPaginationSchema = z.object({
  cursor: z.preprocess(
    (value) => (value === '' || value === 'null' || value === 'undefined' ? undefined : value),
    z.string().trim().min(1).max(512).optional(),
  ),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CursorPaginationInput = z.infer<typeof CursorPaginationSchema>;
