import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { commentIdentity, commentTheme } from '../src/content/reader/comments.ts';
import { slugFromLocation } from '../src/content/urls.ts';
import { moduleOn } from './site.mjs';

test('a discussion keeps its name, whatever the address and the site of the page', () => {
  const slug = 'nested/中文 100%';
  const canonical = commentIdentity('blog', slug);
  const path = 'nested/%E4%B8%AD%E6%96%87%20100%25/';
  // Every discussion there is began under such a name, when the posts were in /blog/.
  assert.equal(canonical.term, '/blog/' + path);
  assert.equal(canonical.backlink, `https://blog.nymphilia.com/${path}#comments`);
  for (const address of [
    `https://blog.nymphilia.com/?post=${encodeURIComponent(slug)}&q=GPU&sort=oldest`,
    `https://blog.nymphilia.com/${path}?q=GPU#heading`,
    `http://localhost:5193/${path}index.html`,
  ])
    assert.deepEqual(
      commentIdentity('blog', slugFromLocation('blog', new URL(address), '/')),
      canonical,
    );
});

test('comment themes use the published styles and follow the explicit site theme', async (t) => {
  assert.equal(commentTheme('night'), 'https://nymphilia.com/giscus/night.css');
  assert.equal(commentTheme('day'), 'https://nymphilia.com/giscus/day.css');
  assert.equal(commentTheme(undefined), commentTheme('day'));
  const onBlog = await moduleOn(t, 'blog', '/src/content/reader/comments.ts');
  assert.equal(onBlog.commentTheme('day'), 'https://blog.nymphilia.com/giscus/day.css');
  for (const theme of ['day', 'night', 'shared']) {
    assert.ok(
      readFileSync(new URL(`../public/giscus/${theme}.css`, import.meta.url), 'utf8').length,
    );
  }
});

test('giscus origin rules allow production and local previews without matching lookalike domains', () => {
  const config = JSON.parse(readFileSync(new URL('../../giscus.json', import.meta.url), 'utf8'));
  const allowed = (origin) =>
    config.origins.includes(origin) ||
    config.originsRegex.some((pattern) => new RegExp(pattern).test(origin));
  for (const origin of [
    'https://nymphilia.com',
    'https://blog.nymphilia.com',
    'http://localhost:5173',
    'http://127.0.0.1:4193',
  ])
    assert.ok(allowed(origin), origin);
  for (const origin of [
    'https://nymphilia.com.evil.test',
    'https://blog.nymphilia.com.evil.test',
    'https://example.com',
    'http://localhost:5173.evil.test',
  ])
    assert.equal(allowed(origin), false);
});
