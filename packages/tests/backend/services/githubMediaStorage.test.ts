import assert from 'node:assert/strict';
import test from 'node:test';
import { createGitHubMediaStorage } from '../../../../apps/backend/src/lib/storage/githubMediaStorage.js';
import { detectCourseMedia, normalizedOriginalName } from '../../../../apps/backend/src/lib/storage/courseMedia.js';

test('detects only supported public course media by file signature', () => {
  assert.deepEqual(detectCourseMedia(Buffer.from('%PDF-1.7')), {
    extension: '.pdf', mimeType: 'application/pdf', folder: 'pdf',
  });
  assert.equal(detectCourseMedia(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.folder, 'images');
  assert.equal(detectCourseMedia(Buffer.from('not a media file')), null);
});

test('uploads public assets under teachme and returns a raw GitHub URL', async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl = '';
  let requestBody = '';
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestBody = String(init?.body);
    return new Response('{}', { status: 201 });
  };
  try {
    const storage = createGitHubMediaStorage({
      owner: 'lurevia', repo: 'lurevia-media', branch: 'main', token: 'test-secret',
    });
    const result = await storage.put(Buffer.from('pdf-content'), 'pdf', '.pdf');

    assert.match(result.path, /^teachme\/pdf\/[0-9a-f-]+\.pdf$/);
    assert.equal(result.url, `https://raw.githubusercontent.com/lurevia/lurevia-media/main/${result.path}`);
    assert.equal(requestUrl, `https://api.github.com/repos/lurevia/lurevia-media/contents/${result.path}`);
    assert.match(requestBody, /cGRmLWNvbnRlbnQ=/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('reports GitHub API failures instead of returning a fake URL', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 403 });
  try {
    const storage = createGitHubMediaStorage({
      owner: 'lurevia', repo: 'lurevia-media', branch: 'main', token: 'test-secret',
    });
    await assert.rejects(storage.put(Buffer.from('image'), 'images', '.png'), /HTTP 403/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('normalizes uploaded filenames without directories or control characters', () => {
  assert.equal(normalizedOriginalName('../lecon\n1.pdf'), 'lecon1.pdf');
});
