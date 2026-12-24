import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { openingHtml, smaller } from '../scripts/opening.mjs';
import { strokes } from '../src/components/signature/signature-strokes.ts';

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
  assert.match(css, /calc\(var\(--for\) \* 0\.24s\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/);
  assert.match(css, /:root:not\(\[data-theme='day'\]\) \.opening\{/);
});
