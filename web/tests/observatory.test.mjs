import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeStars, randomStar, topicFor } from '../src/observatory/catalog.ts';
import { renderSitemap } from '../scripts/content/sitemap.mjs';

const entry = {
  slug: 'field notes/day one',
  title: 'A walk by the sea',
  tags: [],
  date: '2026-09-09',
  section: 'Life',
};

test('the star map merges the public collections by date and preserves nested paths', () => {
  const locked = { ...entry, slug: 'secret', locked: '/sealed/secret' };
  const stars = makeStars([entry, locked], [locked, { ...entry, date: '2026-10-02' }]);
  assert.deepEqual(
    stars.map((star) => star.path),
    ['/notes/field%20notes/day%20one/', '/blog/field%20notes/day%20one/'],
  );
  assert.deepEqual(makeStars([locked], []), []);
});

test('constellations use tags before title and section, with a home for personal writing', () => {
  assert.equal(topicFor(entry), 'journal');
  assert.equal(topicFor({ ...entry, section: '科学计算' }), 'science');
  assert.equal(
    topicFor({ ...entry, title: 'Some thoughts on AI', section: 'Scientific computing' }),
    'ml',
  );
  assert.equal(topicFor({ ...entry, title: 'Numerical simulation', tags: ['CUDA'] }), 'hpc');
  assert.equal(topicFor({ ...entry, tags: ['ngspice'] }), 'science');
  assert.equal(topicFor({ ...entry, title: 'A train journey' }), 'journal');
});

test('the telescope skips the previous selection when another star exists', () => {
  const stars = makeStars([entry], [entry]);
  assert.equal(randomStar([]), undefined);
  assert.equal(randomStar([stars[0]], stars[0]), stars[0]);
  assert.equal(randomStar(stars, stars[0]), stars[1]);
  assert.equal(randomStar(stars, stars[1]), stars[0]);
});

test('the sitemap lists the observatory once without a fabricated update date', () => {
  const xml = renderSitemap([], 'https://example.com/', ['/observatory/', '/observatory/']);
  assert.equal(xml.split('<loc>https://example.com/observatory/</loc>').length, 2);
  assert.doesNotMatch(xml, /lastmod/);
});

test('the drawing over the notes keeps its place after a visit to the star map', async () => {
  const read = (file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
  // Pages swapped in place keep the styles of those before, and both have a constellation.
  assert.match(await read('notes/Constellation.tsx'), /className="constellation"/);
  assert.doesNotMatch(await read('observatory/observatory.css'), /(?:^|[,}])\s*\.constellation/m);
});
