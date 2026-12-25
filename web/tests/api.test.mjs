import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { checkApi } from '../scripts/api/check.mjs';
import { readContract } from '../scripts/api/contract.mjs';
import { createMockApi, startMockApi } from '../scripts/api/mock.mjs';
import { fixtureBundle, privateName, readPrivate } from '../scripts/content/private.mjs';

/** Serves `answer` on this computer while `body` runs with its address. */
async function serving(answer, body) {
  const server = http.createServer(answer);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    return await body(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('the made-up private bundle is one the contract describes', () => {
  const { manifest, documents, files } = readPrivate(fixtureBundle);
  assert.deepEqual(readContract().validate('PrivateManifest', manifest), []);
  for (const page of manifest.pages) {
    assert.equal(!!page.document, page.level !== null, page.path);
    if (page.document) assert.equal(JSON.parse(documents.get(page.document)).slug.length > 0, true);
  }
  for (const [name, file] of files) {
    assert.equal(privateName(fs.readFileSync(file), path.extname(name)), name);
    assert.ok(manifest.levels.includes(manifest.files[name].level), name);
  }
  // Every level has a document, so the checks can tell levels apart.
  for (const level of manifest.levels)
    assert.ok(
      manifest.pages.some((page) => page.level === level),
      level,
    );
});

test('the stand-in API passes every check of the contract', async () => {
  const mock = await startMockApi({ port: 0, log: () => {} });
  try {
    const lines = [];
    const counts = await checkApi(mock.url, { log: (line) => lines.push(line) });
    assert.equal(counts.failed, 0, lines.join('\n'));
    assert.equal(counts.skipped, 0, lines.join('\n'));
    assert.ok(counts.passed > 40, `only ${counts.passed} checks ran`);
  } finally {
    await mock.close();
  }
});

test('a backend that signs no one in learns from headers who is reading', async () => {
  const blog = await startMockApi({ port: 0, log: () => {}, part: 'blog' });
  try {
    const lines = [];
    const counts = await checkApi(blog.url, { log: (line) => lines.push(line) });
    assert.equal(counts.failed, 0, lines.join('\n'));
    assert.ok(counts.passed > 25, `only ${counts.passed} checks ran`);
    assert.doesNotMatch(lines.join('\n'), /^(?:auth|private) · /m);
  } finally {
    await blog.close();
  }
});

test('beside a backend, only the sign-in part says who is reading', async () => {
  const signIn = createMockApi({ log: () => {}, part: 'sign-in' });
  const seen = [];
  const backend = (req, res) => {
    const named = Object.entries(req.headers).filter(([name]) => name.startsWith('x-reader-'));
    seen.push([req.url, Object.fromEntries(named)]);
    res.end();
  };
  await serving(
    (req, res) => signIn(req, res, () => backend(req, res)),
    async (site) => {
      const claims = { 'x-reader-id': 'mock-admin', 'x-reader-groups': 'admin' };
      const as = (role) => ({ headers: { ...claims, cookie: `mock-session=${role}` } });
      await fetch(`${site}/api/comments`, { headers: claims });
      await fetch(`${site}/api/comments`, as('friend'));
      await fetch(`${site}/api/comments`, as('guest'));
      assert.deepEqual(seen, [
        ['/api/comments', {}],
        [
          '/api/comments',
          { 'x-reader-id': 'mock-friend', 'x-reader-name': 'Mei', 'x-reader-groups': 'friends' },
        ],
        ['/api/comments', { 'x-reader-id': 'mock-guest', 'x-reader-name': 'Visitor' }],
      ]);
      // Signing in and locked documents never reach the backend.
      const me = await fetch(`${site}/api/me`, { headers: claims });
      assert.deepEqual(await me.json(), { user: null });
      const letter = `${site}/api/private/document?path=%2Fblog%2Fcontract-family%2F`;
      assert.equal((await fetch(letter, { headers: claims })).status, 401);
      assert.equal((await fetch(letter, as('friend'))).status, 403);
      assert.equal((await fetch(letter, as('family'))).status, 200);
      assert.equal(seen.length, 3);
    },
  );
});

test('a backend that only answers /api/health passes, with nothing else checked', () =>
  serving(
    (req, res) => {
      res.writeHead(req.url === '/api/health' ? 200 : 404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, version: 'test', features: [] }));
    },
    async (site) => {
      const lines = [];
      const counts = await checkApi(site, { log: (line) => lines.push(line) });
      assert.deepEqual(counts, { passed: 1, failed: 0, skipped: 0 }, lines.join('\n'));
    },
  ));

test('a wrong answer is reported, with what the contract wanted', () =>
  serving(
    (_req, res) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: 'yes', features: [] }));
    },
    async (site) => {
      const lines = [];
      const counts = await checkApi(site, { log: (line) => lines.push(line) });
      assert.equal(counts.failed, 1);
      const said = lines.join('\n');
      assert.match(said, /\/ok must be equal to constant/);
      assert.match(said, /must have required property 'version'/);
    },
  ));
