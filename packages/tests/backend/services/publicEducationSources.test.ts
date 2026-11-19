import assert from 'node:assert/strict';
import test from 'node:test';
import { ServiceUnavailableError } from '../../../../apps/backend/src/lib/errors.js';
import { fetchMinistryNews } from '../../../../apps/backend/src/modules/community/service/publicEducationSources.js';

test('ministry news exposes plain titles and accepts only official ministry links', async () => {
  const news = await fetchMinistryNews(async () => new Response(JSON.stringify([
    {
      date: '2026-11-12T16:56:59',
      link: 'https://www.education.gov.mg/actualite/',
      title: { rendered: '<b>Actualité</b> &amp; école' },
    },
  ]), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  assert.deepEqual(news, [{
    title: 'Actualité & école',
    url: 'https://www.education.gov.mg/actualite/',
    publishedAt: '2026-11-12T16:56:59',
  }]);

  await assert.rejects(
    fetchMinistryNews(async () => new Response(JSON.stringify([{
      date: '2026-11-12T16:56:59',
      link: 'https://attacker.example/',
      title: { rendered: 'Lien non fiable' },
    }]), { status: 200 })),
    ServiceUnavailableError,
  );
});

test('ministry news surfaces upstream HTTP and malformed payload failures', async () => {
  await assert.rejects(fetchMinistryNews(async () => new Response('', { status: 503 })), ServiceUnavailableError);
  await assert.rejects(fetchMinistryNews(async () => new Response('{bad json', { status: 200 })), ServiceUnavailableError);
});
