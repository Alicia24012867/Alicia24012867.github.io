import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { openingHtml, smaller } from '../scripts/opening.mjs';
import { strokes } from '../src/components/signature/signature-strokes.ts';
import { openingHold, openingPlan, sameSite } from '../src/opening.ts';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const css = smaller(read('src/styles/opening.css'));
const page = `<html>
  <head>
    <title>A page</title>
    <link rel="stylesheet" crossorigin href="/assets/global.css">
    <link rel="stylesheet" crossorigin href="/assets/home.css">
  </head>
  <body>
    <div id="root"></div>
    <noscript>Words</noscript>
  </body>
</html>`;
const opened = openingHtml(page, { css, slices: '/assets/slices.css' });

test('no style of a page holds back its first picture', () => {
  const sheets = [...opened.matchAll(/<link rel="stylesheet"[^>]*>/g)].map(([link]) => link);
  // The rules of the Chinese slices come at leisure, and take effect once they are there.
  assert.equal(sheets.length, 1);
  assert.match(
    sheets[0],
    /href="\/assets\/slices\.css" media="print" onload="this\.onload=null;this\.media='all'"/,
  );
  // The others are fetched at once, and put on in the order they had, after the slices: the
  // quotes of Latin width in fonts.css have to win over those in a slice.
  const styles = [...opened.matchAll(/<link rel="preload" as="style" crossorigin href="([^"]+)"/g)];
  assert.deepEqual(
    styles.map(([, href]) => href),
    ['/assets/global.css', '/assets/home.css'],
  );
  assert.ok(opened.indexOf(sheets[0]) < styles[0].index);
  assert.ok(opened.lastIndexOf('data-style />') < opened.indexOf('<script data-opening>'));
  assert.ok(opened.indexOf('<script data-opening>') < opened.indexOf('</head>'));
});

test('the sky and the whole signature stand beside the empty page, and stay small', () => {
  assert.match(opened, /<div id="root"><\/div>\s*<div class="opening" aria-hidden="true">/);
  assert.equal(opened.match(/<path pathLength="1"/g).length, strokes.length);
  // Without this WebKit leaves the screen empty until the styles and scripts are there.
  assert.match(opened, /<canvas width="64" height="64"><\/canvas>/);
  // The first noscript of a page is where share.mjs puts the words of a document.
  assert.equal(opened.match(/<noscript/g).length, 1);
  const more = gzipSync(opened).length - gzipSync(page).length;
  assert.ok(more < 2500, `The opening adds ${more} bytes to every page`);
  assert.throws(() => openingHtml('<html></html>', { css, slices: '' }), /no place/);
});

test('the styles of the opening mean the same without their spaces', () => {
  assert.doesNotMatch(css, /\/\*|\n| {2}/);
  assert.equal(css.split('{').length, css.split('}').length);
  assert.match(css, /^\.opening\{position:fixed;inset:0;/);
  assert.match(css, /calc\(var\(--for\) \* 0\.28s\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/);
  assert.match(css, /:root:not\(\[data-theme='day'\]\) \.opening\{/);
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

test('return visits skip before the pen touches paper, but never cut off a visible signature', () => {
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
  // Slow return visit where the pen has already started writing: let it finish cleanly.
  assert.deepEqual(
    openingPlan({
      immediate: false,
      firstVisit: false,
      stroke: { start: 348, end: 2007, elapsed: 420 },
      sinceStart: 420,
    }),
    { kind: 'fade', wait: Math.round(2007 + openingHold - 420) },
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
