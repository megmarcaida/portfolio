import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPortfolio, isSafeHttpUrl, loadPortfolio } from '../src/portfolio.js';

const bundled = JSON.parse(
  readFileSync(new URL('../../backend/resources/data/portfolio.json', import.meta.url)),
);

test('public content has a valid schema and unique project slugs', () => {
  assert.ok(isPortfolio(bundled));
  assert.equal(new Set(bundled.projects.map((project) => project.slug)).size, bundled.projects.length);
});

test('static mode makes no API request', async () => {
  let calls = 0;
  const result = await loadPortfolio({
    bundled,
    fetchImpl: () => {
      calls += 1;
    },
  });

  assert.equal(calls, 0);
  assert.equal(result, bundled);
});

test('skill scores accept null or whole numbers from 1 to 10', () => {
  const content = structuredClone(bundled);

  for (const score of [null, 1, 10]) {
    content.skillRatings[0].score = score;
    assert.ok(isPortfolio(content));
  }

  for (const score of [0, 11, 5.5, '9', undefined]) {
    content.skillRatings[0].score = score;
    assert.equal(isPortfolio(content), false);
  }

  delete content.skillRatings;
  assert.ok(isPortfolio(content), 'older API responses remain valid');
});

test('unsafe API base URLs make no request', async () => {
  let calls = 0;
  const result = await loadPortfolio({
    baseUrl: 'javascript:alert(1)',
    bundled,
    fetchImpl: () => {
      calls += 1;
    },
  });

  assert.equal(calls, 0);
  assert.equal(result, bundled);
});

test('network and malformed responses preserve bundled content', async () => {
  const failingRequests = [
    async () => { throw new Error('offline'); },
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => ({ profile: { name: 'Incomplete' } }) }),
  ];

  for (const fetchImpl of failingRequests) {
    const result = await loadPortfolio({
      baseUrl: 'https://api.example.com/api/v1',
      bundled,
      fetchImpl,
    });

    assert.equal(result, bundled);
  }
});

test('valid API content replaces bundled content', async () => {
  const updated = structuredClone(bundled);
  updated.profile.intro = 'An updated introduction.';
  let requestedUrl;

  const result = await loadPortfolio({
    baseUrl: 'https://api.example.com/api/v1/?ignored=true',
    bundled,
    fetchImpl: async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => updated };
    },
  });

  assert.equal(result, updated);
  assert.equal(requestedUrl, 'https://api.example.com/api/v1/portfolio');
});

test('API timeout falls back to bundled content', async () => {
  const result = await loadPortfolio({
    baseUrl: 'https://api.example.com/api/v1',
    bundled,
    timeoutMs: 5,
    fetchImpl: (_, { signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(new Error('timeout')));
    }),
  });

  assert.equal(result, bundled);
});

test('cancellation falls back without updating content', async () => {
  const controller = new AbortController();
  const request = loadPortfolio({
    baseUrl: 'https://api.example.com/api/v1',
    bundled,
    signal: controller.signal,
    fetchImpl: (_, { signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(new Error('cancelled')));
    }),
  });

  controller.abort();
  assert.equal(await request, bundled);
});

test('unsafe links from API content are rejected', () => {
  const unsafe = structuredClone(bundled);
  unsafe.projects[0].links[0].url = 'javascript:alert(1)';

  assert.equal(isPortfolio(unsafe), false);
  assert.equal(isSafeHttpUrl('https://example.com/path'), true);
  assert.equal(isSafeHttpUrl('https://user:secret@example.com/path'), false);
});

test('duplicate API project slugs are rejected', () => {
  const duplicate = structuredClone(bundled);
  duplicate.projects[1].slug = duplicate.projects[0].slug;

  assert.equal(isPortfolio(duplicate), false);
});
