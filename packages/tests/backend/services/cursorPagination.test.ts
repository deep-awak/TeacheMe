import assert from 'node:assert/strict';
import test from 'node:test';
import { ValidationError } from '@/lib/errors.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

test('cursor pagination keeps a stable descending order across timestamp ties', () => {
  const records = [
    { id: 'older', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'same-a', createdAt: '2026-01-02T00:00:00.000Z' },
    { id: 'same-c', createdAt: '2026-01-02T00:00:00.000Z' },
    { id: 'same-b', createdAt: '2026-01-02T00:00:00.000Z' },
  ];

  const firstPage = paginateByCreatedAt(records, { limit: 2 });
  assert.deepEqual(firstPage.items.map((item) => item.id), ['same-c', 'same-b']);
  assert.equal(firstPage.totalCount, 4);
  assert.equal(firstPage.hasMore, true);
  assert.ok(firstPage.nextCursor);

  const secondPage = paginateByCreatedAt(records, { limit: 2, cursor: firstPage.nextCursor ?? undefined });
  assert.deepEqual(secondPage.items.map((item) => item.id), ['same-a', 'older']);
  assert.equal(secondPage.totalCount, 4);
  assert.equal(secondPage.hasMore, false);
  assert.equal(secondPage.nextCursor, null);
});

test('cursor pagination rejects malformed cursors', () => {
  assert.throws(
    () => paginateByCreatedAt([], { cursor: 'not-a-valid-cursor', limit: 10 }),
    ValidationError,
  );
});

test('CursorPaginationSchema treats null, undefined, and empty cursor query params as omitted', () => {
  for (const cursor of ['', 'null', 'undefined', undefined]) {
    const parsed = CursorPaginationSchema.parse({ cursor, limit: '20' });
    assert.equal(parsed.cursor, undefined);
    assert.equal(parsed.limit, 20);
  }
});
