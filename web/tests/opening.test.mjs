import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { openingMarkup, smaller } from '../scripts/opening.mjs';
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
