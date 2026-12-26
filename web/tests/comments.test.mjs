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

const cssTokens = (block) =>
  Object.fromEntries(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]),
  );

test('mirrored day and night ink tokens stay aligned with global.css', () => {
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const globalCss = read('src/styles/global.css');
  const day = cssTokens(globalCss.match(/^:root\s*\{([^}]*)\}/m)[1]);
  const night = cssTokens(globalCss.match(/^\[data-theme='night'\]\s*\{([^}]*)\}/m)[1]);

  const giscusDay = cssTokens(read('public/giscus/day.css'));
  const giscusNight = cssTokens(read('public/giscus/night.css'));
  assert.equal(giscusDay['--color-fg-default'], day['--ink']);
  assert.equal(giscusDay['--color-fg-muted'], day['--muted']);
  assert.equal(giscusDay['--color-canvas-default'], day['--page']);
  assert.equal(giscusDay['--color-border-default'], day['--line']);
  assert.equal(giscusNight['--color-fg-default'], night['--ink']);
  assert.equal(giscusNight['--color-fg-muted'], night['--muted']);
  assert.equal(giscusNight['--color-canvas-default'], night['--page']);
  assert.equal(giscusNight['--color-border-default'], night['--line']);

  const mermaid = read('src/content/reader/renderMermaid.ts');
  const mermaidDay = mermaid.match(/dayVariables\s*=\s*\{([^}]*)\}/)[1];
  const mermaidNight = mermaid.match(/nightVariables\s*=\s*\{([^}]*)\}/)[1];
  assert.match(mermaidDay, new RegExp(`textColor:\\s*'${day['--ink']}'`));
  assert.match(mermaidDay, new RegExp(`titleColor:\\s*'${day['--heading']}'`));
  assert.match(mermaidNight, new RegExp(`textColor:\\s*'${night['--ink']}'`));
  assert.match(mermaidNight, new RegExp(`titleColor:\\s*'${night['--heading']}'`));

  const offline = read('public/offline.html');
  const offlineDay = cssTokens(offline.match(/:root\s*\{([^}]*)\}/)[1]);
  const offlineNight = cssTokens(offline.match(/:root\[data-theme='night'\]\s*\{([^}]*)\}/)[1]);
  for (const key of ['--page', '--heading', '--muted', '--blue', '--blue-strong', '--sky']) {
    assert.equal(offlineDay[key], day[key], `offline day ${key}`);
    assert.equal(offlineNight[key], night[key], `offline night ${key}`);
  }
});
