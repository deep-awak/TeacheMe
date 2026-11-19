import type { CursorPage, CursorPageRequest } from '@teachme/shared';
import { ValidationError } from '@/lib/errors.js';

type CursorRecord = {
  id: string;
  createdAt: string;
};

type CursorPosition = CursorRecord;

function decodeCursor(cursor: string): CursorPosition {
  if (!/^[A-Za-z0-9_-]+$/.test(cursor)) {
    throw new ValidationError('Curseur de pagination invalide.');
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as unknown;
  } catch {
    throw new ValidationError('Curseur de pagination invalide.');
  }

  if (
    typeof decoded !== 'object'
    || decoded === null
    || !('id' in decoded)
    || !('createdAt' in decoded)
    || typeof decoded.id !== 'string'
    || decoded.id.length === 0
    || typeof decoded.createdAt !== 'string'
    || !Number.isFinite(Date.parse(decoded.createdAt))
  ) {
    throw new ValidationError('Curseur de pagination invalide.');
  }

  return { id: decoded.id, createdAt: decoded.createdAt };
}

function encodeCursor(record: CursorRecord): string {
  return Buffer.from(JSON.stringify({
    id: record.id,
    createdAt: record.createdAt,
  })).toString('base64url');
}

export function paginateByCreatedAt<T extends CursorRecord>(
  records: readonly T[],
  request: CursorPageRequest,
): CursorPage<T> {
  const limit = Math.min(100, Math.max(1, Math.trunc(request.limit ?? 20)));
  const sorted = [...records].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id),
  );
  const cursorPosition = request.cursor ? decodeCursor(request.cursor) : null;
  const filtered = cursorPosition
    ? sorted.filter((record) =>
        record.createdAt < cursorPosition.createdAt
        || (record.createdAt === cursorPosition.createdAt && record.id < cursorPosition.id),
      )
    : sorted;
  const pageItems = filtered.slice(0, limit + 1);
  const hasMore = pageItems.length > limit;
  const items = pageItems.slice(0, limit);
  const lastItem = items.at(-1);

  return {
    items,
    nextCursor: hasMore && lastItem ? encodeCursor(lastItem) : null,
    hasMore,
    totalCount: sorted.length,
  };
}
