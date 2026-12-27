import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import {
  filesOnHover,
  openingMarkup,
  pageStyles,
  preloadModules,
  smaller,
} from '../scripts/opening.mjs';
import { strokes } from '../src/components/signature/signature-strokes.ts';
import { openingHold, openingPlan, sameSite } from '../src/opening.ts';

const css = smaller(readFileSync(new URL('../src/styles/opening.css', import.meta.url), 'utf8'));

test('the sky and the whole signature stay small and step aside without scripts', () => {
  assert.match(openingMarkup, /^<div class="opening" aria-hidden="true">/);
  assert.equal(openingMarkup.match(/<path pathLength="1"/g).length, strokes.length);
  // Without this WebKit leaves the screen empty until the styles and scripts are there.
  assert.match(openingMarkup, /<canvas width="64" height="64"><\/canvas>/);
  assert.match(css, /@media \(scripting:none\)\{\.opening\{display:none\}\}/);
  const more = gzipSync(`<style data-opening>${css}</style>${openingMarkup}`).length;
  assert.ok(more < 2500, `The opening adds ${more} bytes to every page`);
});

test('the styles of the opening mean the same without their spaces', () => {
  assert.doesNotMatch(css, /\/\*|\n| {2}/);
  assert.equal(css.split('{').length, css.split('}').length);
  assert.match(css, /^\.opening\{position:fixed;inset:0;/);
  assert.match(css, /calc\(var\(--for\) \* 0\.28s\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/);
  assert.match(css, /:root:not\(\[data-theme='day'\]\) \.opening\{/);
  assert.equal(smaller('/* note */ .a { color: red; }'), '.a{color:red}');
});

test('the page styles keep their order and leave the font slices alone', () => {
  const first = '<link rel="stylesheet" href="/assets/global.css">';
  const last = '<link rel="stylesheet" href="/assets/post.css">';
  const slices =
    '<link rel="stylesheet" href="/assets/slices.css" media="print">' +
    '<noscript><link rel="stylesheet" href="/assets/slices.css" media="all"></noscript>';
  const head = `<head>${first}${slices}${last}</head>`;
  const read = (url) => (url.includes('global') ? 'p{color:red}' : 'p{color:blue}');
  const style = '<style data-page>p{color:red}\np{color:blue}</style>';
  assert.equal(pageStyles(head, read), `<head>${style}${slices}</head>`);
  assert.equal(
    pageStyles(head + openingMarkup + '<main>', read),
    `<head>${slices}</head>${openingMarkup}${style}<main>`,
  );
});

test('only the album and locked posts carry the styles of the album', () => {
  const links = ['page', 'album-1a.B2'].map(
    (name) => `<link rel="stylesheet" href="/assets/${name}.css">`,
  );
  const styled = (rest) => pageStyles(links.join('') + rest, (href) => `[${href}]`);
  assert.doesNotMatch(styled('<p>A post</p>'), /album/);
  assert.match(styled('<astro-island component-export="AlbumPostReader">'), /\[\/assets\/album/);
  assert.match(styled('<meta name="locked-article" content="trip">'), /\[\/assets\/album/);
});

test('inline styles cannot end the tag or resolve a URL against the page', () => {
  const inline = (css) => pageStyles('<link rel="stylesheet" href="/assets/a.css">', () => css);
  for (const url of ["'../pic.png'", ' "pic.png" ', 'fonts/f.woff'])
    assert.throws(() => inline(`a{background:URL(${url})}`), /Relative URL/);
  assert.throws(() => inline('a{content:"</StYlE>"}'), /Unsafe/);
  const css = `a{background:url("/pic.png"),url('https://example.com/sky'),url("data:image/svg+xml,url(%23g)");content:"$&"}`;
  assert.equal(inline(css), `<style data-page>${css}</style>`);
});

test('only static dependencies and load islands follow the text, once each', () => {
  const island = (client) =>
    `<astro-island component-url="/${client}.js" renderer-url="/renderer.js" client="${client}"></astro-island>`;
  const body =
    '<body><script type="module" src="/page.js"></script>' +
    ['load', 'idle', 'visible', 'only'].map(island).join('') +
    '<p>Text</p>';
  const imports = new Map([
    ['/page.js', ['/shared.js']],
    ['/shared.js', ['/page.js', '/leaf.js']],
    ['/load.js', ['/shared.js']],
    ['/renderer.js', ['/runtime.js']],
    ['/runtime.js', []],
    ['/leaf.js', []],
  ]);
  const links = ['load', 'renderer', 'shared', 'runtime', 'leaf']
    .map((name) => `<link rel="modulepreload" crossorigin href="/${name}.js">`)
    .join('');
  assert.equal(preloadModules(body + '</body>', imports), body + links + '</body>');
  imports.delete('/leaf.js');
  assert.throws(() => preloadModules(body, imports), /Unknown module/);
});

test('links to files wait for a pointer, and only pages are fetched ahead', () => {
  const file = '<a href="/assets/photo.Ab-1.jpeg" aria-label="Full size">';
  assert.equal(filesOnHover(file), file.replace('<a', '<a data-astro-prefetch="hover"'));
  for (const kept of [
    filesOnHover(file),
    '<a href="/moments/">',
    '<a class="x" href="/v1.2/notes/#a.b">',
    '<a href="https://example.com/a.pdf">',
    '<a href="//example.com/a.pdf">',
    '<abbr title="a.b">',
  ])
    assert.equal(filesOnHover(kept), kept);
});

test('first visits let the signature finish and rest before fading out', () => {
  const stroke = { start: 348, end: 2007, elapsed: 120 };
  assert.deepEqual(openingPlan({ immediate: false, firstVisit: true, stroke, sinceStart: 120 }), {
    kind: 'fade',
    wait: Math.round(2007 + openingHold - 120),
  });
  // Mid-stroke load continues smoothly from where the pen is rather than restarting or cutting off.
  assert.deepEqual(
    openingPlan({
      immediate: false,
      firstVisit: true,
      stroke: { start: 348, end: 2007, elapsed: 900 },
      sinceStart: 900,
    }),
    { kind: 'fade', wait: Math.round(2007 + openingHold - 900) },
  );
  // Very slow loads where the signature already finished holding fade out without extra delay.
  assert.deepEqual(
    openingPlan({
      immediate: false,
      firstVisit: true,
      stroke: { start: 348, end: 2007, elapsed: 2600 },
      sinceStart: 2600,
    }),
    { kind: 'fade', wait: 0 },
  );
});

test('return visits never wait for the signature', () => {
  // Fast return visit before stroke 1 starts: remove immediately with no flash.
  assert.deepEqual(
    openingPlan({
      immediate: false,
      firstVisit: false,
      stroke: { start: 348, end: 2007, elapsed: 180 },
      sinceStart: 180,
    }),
    { kind: 'remove' },
  );
  // Slow return visit where the pen has already started writing: dissolve it at once.
  assert.deepEqual(
    openingPlan({
      immediate: false,
      firstVisit: false,
      stroke: { start: 348, end: 2007, elapsed: 420 },
      sinceStart: 420,
    }),
    { kind: 'fade', wait: 0 },
  );
  // Reduced motion or hidden tab always clears immediately.
  assert.deepEqual(
    openingPlan({
      immediate: true,
      firstVisit: true,
      stroke: { start: 348, end: 2007, elapsed: 100 },
      sinceStart: 100,
    }),
    { kind: 'remove' },
  );
  // Without Web Animations timing, fast return visits skip and others fade without hanging.
  assert.deepEqual(openingPlan({ immediate: false, firstVisit: false, sinceStart: 200 }), {
    kind: 'remove',
  });
  assert.deepEqual(openingPlan({ immediate: false, firstVisit: true, sinceStart: 200 }), {
    kind: 'fade',
    wait: 0,
  });
});

test('same-site referrers cover the root domain, subdomains and identical local hosts', () => {
  assert.equal(sameSite('', 'nymphilia.com'), false);
  assert.equal(sameSite('https://github.com/Alicia24012867', 'nymphilia.com'), false);
  assert.equal(sameSite('https://nymphilia.com/', 'blog.nymphilia.com'), true);
  assert.equal(sameSite('https://blog.nymphilia.com/thoughts_on_ai/', 'wiki.nymphilia.com'), true);
  assert.equal(sameSite('https://evilnymphilia.com/', 'nymphilia.com'), false);
  assert.equal(sameSite('http://127.0.0.1:4173/', '127.0.0.1'), true);
  assert.equal(sameSite('not a url', 'nymphilia.com'), false);
});
