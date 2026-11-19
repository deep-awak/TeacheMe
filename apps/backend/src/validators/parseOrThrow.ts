import { ValidationError } from '../lib/errors.js';
import type { z } from 'zod';

export function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new ValidationError(firstIssue?.message ?? 'Données fournies invalides.');
  }
  return parsed.data;
}
