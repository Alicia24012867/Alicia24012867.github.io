import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openingMarkup, signatureSvg } from '../scripts/opening.mjs';
import { strokes } from '../src/components/signature/signature-strokes.ts';
import { createWaiter, waitDelay, waitIn } from '../src/wait.ts';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const css = read('../src/styles/waiting.css');
const openingCss = read('../src/styles/opening.css');
const waitingSource = read('../src/waiting.ts');

test('the waiting SVG is the opening signature and carries no letter outlines', () => {
  const fromOpening = openingMarkup
    .match(/<svg[\s\S]*?<\/svg>/)?.[0]
    ?.replace(' class="opening-name"', '');
  assert.equal(signatureSvg, fromOpening);
  assert.equal(signatureSvg.match(/<path pathLength="1"/g)?.length, strokes.length);
  const whole = strokes[strokes.length - 1].end;
  assert.ok(signatureSvg.includes(`--whole:${whole}`), 'SVG carries --whole from the strokes');
  for (const stroke of strokes) {
    assert.ok(signatureSvg.includes(`d="${stroke.d}"`));
    assert.ok(!signatureSvg.includes(stroke.outline), 'SVG must not include heavy outlines');
  }
  assert.doesNotMatch(waitingSource, /signature-strokes/);
});

test('the waiting styles rest in the written name and match the opening colours', () => {
  assert.match(
    css,
    /@property --written\s*\{\s*syntax:\s*'<number>';\s*inherits:\s*true;\s*initial-value:\s*1;\s*\}/,
  );
  // The looping pen animation uses no fill-mode so global.css ending animations leaves --written: 1.
  const pen = css.match(/\.waiting:not\(\[data-known\]\) svg\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(pen, /animation:\s*waiting-pen\s+4s\s+linear\s+infinite;/);
  assert.doesNotMatch(pen, /\b(?:forwards|both)\b/);
  // Fade-in animates only from opacity: 0, ending at opacity: 1.
  const fadeIn = css.match(/@keyframes waiting-in\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(fadeIn, /from\s*\{\s*opacity:\s*0;\s*\}/);
  assert.doesNotMatch(fadeIn, /to\s*\{\s*opacity:\s*0/);
  // Reduced motion holds the full signature even if progress was reported.
  const reduced = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(reduced, 'missing reduced-motion block');
  assert.match(reduced, /animation:\s*none;/);
  assert.match(reduced, /--written:\s*1 !important;/);
  // Stroke progress clamps to [0, 1] and hides each path before its turn.
  assert.match(
    css,
    /clamp\(0,\s*\(var\(--written\)\s*\*\s*var\(--whole\)\s*-\s*var\(--at\)\)\s*\/\s*var\(--for\),\s*1\)/,
  );
  assert.match(css, /opacity:\s*clamp\(0,\s*var\(--t\)\s*\*\s*1000,\s*1\)/);
  // Night colours match the opening on themed and unthemed pages alike.
  assert.match(css, /:root:not\(\[data-theme='day'\]\) \.waiting\b/);
  for (const colour of ['#203b58', '#dceafa', '#edf5fe', '#1b3057', '#111e33']) {
    assert.ok(openingCss.includes(colour), colour);
    assert.ok(css.includes(colour), `waiting.css matches opening colour ${colour}`);
  }
  assert.match(css, /@media print\s*\{\s*\.waiting\s*\{\s*display:\s*none;\s*\}\s*\}/);
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeHost(connected = true) {
  return { isConnected: connected };
}

function fakeViewLog() {
  const events = [];
  const dismissers = [];
  const show = (place, label, onDismiss) => {
    let dismiss = onDismiss;
    events.push(['show', place, label]);
    const handle = {
      triggerDismiss: () => dismiss(),
    };
    dismissers.push(handle);
    return {
      reach(part, words) {
        events.push(['reach', part, words]);
      },
      take(nextLabel, nextDismiss) {
        dismiss = nextDismiss;
        events.push(['take', nextLabel]);
      },
      end() {
        events.push(['end']);
      },
    };
  };
  return { events, dismissers, show };
}

test('waitIn waits half a second by default and leaves quick arrivals undisturbed', async () => {
  assert.equal(waitDelay, 500);
  let loads = 0;
  const custom = createWaiter(async () => {
    loads++;
    return fakeViewLog().show;
  }, 30);
  const host = fakeHost();
  const fast = custom(host, 'Loading');
  fast.reach(0.4, '4 of 10 MB');
  fast.end();
  await sleep(50);
  assert.equal(loads, 0);

  // Real exported waitIn can also be started and ended cleanly without a browser.
  const real = waitIn(host, 'Loading');
  real.reach(0.2);
  real.end();
  real.end();
});

test('buffered progress is clamped and forwarded once the waiting view appears', async () => {
  const { events, show } = fakeViewLog();
  const custom = createWaiter(async () => show, 15);
  const host = fakeHost();
  const w = custom(host, 'Loading PDF');
  w.reach(-0.5, '0 MB');
  w.reach(1.4, '19.4 of 19.4 MB');
  await sleep(35);
  assert.deepEqual(events, [
    ['show', host, 'Loading PDF'],
    ['reach', 1, '19.4 of 19.4 MB'],
  ]);
  w.reach(Number.NaN);
  w.reach(0.5, '5 of 10 MB');
  w.end();
  w.reach(0.9, 'ignored after end');
  w.end();
  assert.deepEqual(events, [
    ['show', host, 'Loading PDF'],
    ['reach', 1, '19.4 of 19.4 MB'],
    ['reach', 0, undefined],
    ['reach', 0.5, '5 of 10 MB'],
    ['end'],
  ]);
});

test('a second wait on the same place takes over without a flicker and owns dismissal', async () => {
  const { events, dismissers, show } = fakeViewLog();
  const custom = createWaiter(async () => show, 15);
  const host = fakeHost();

  const first = custom(host, 'First');
  await sleep(35);
  const second = custom(host, 'Second');
  // Ending or updating the superseded first wait does nothing.
  first.reach(0.5, 'stale');
  first.end();
  second.reach(0.25, '2.5 of 10 MB');
  // User dismissal (click or Escape) now closes the second wait.
  dismissers[0].triggerDismiss();
  second.reach(0.8, 'ignored after dismiss');
  second.end();

  assert.deepEqual(events, [
    ['show', host, 'First'],
    ['take', 'Second'],
    ['reach', 0.25, '2.5 of 10 MB'],
    ['end'],
  ]);
});

test('replacing a pending wait drops its timer and buffered progress', async () => {
  const { events, show } = fakeViewLog();
  const custom = createWaiter(async () => show, 20);
  const host = fakeHost();

  const first = custom(host, 'First');
  first.reach(0.6, 'old');
  const second = custom(host, 'Second');
  first.end();
  await sleep(40);
  second.end();

  assert.deepEqual(events, [['show', host, 'Second'], ['end']]);
});

test('ending while the view chunk is still loading, or detaching the host, mounts nothing', async () => {
  const { events, show } = fakeViewLog();
  let resolveLoad;
  const custom = createWaiter(
    () =>
      new Promise((resolve) => {
        resolveLoad = () => resolve(show);
      }),
    10,
  );
  const host = fakeHost();
  const w = custom(host, 'Slow chunk');
  await sleep(25);
  w.end();
  resolveLoad();
  await sleep(10);
  assert.deepEqual(events, []);

  // Disconnected host never receives a waiting view.
  const detached = createWaiter(async () => show, 10);
  const gone = fakeHost(false);
  const d = detached(gone, 'Detached');
  await sleep(25);
  d.end();
  assert.deepEqual(events, []);
});

test('waits on distinct places stay independent', async () => {
  const { events, show } = fakeViewLog();
  const custom = createWaiter(async () => show, 10);
  const a = fakeHost();
  const b = fakeHost();
  const wa = custom(a, 'A');
  const wb = custom(b, 'B');
  await sleep(25);
  wa.end();
  wb.reach(0.5, 'half');
  wb.end();
  assert.deepEqual(events, [
    ['show', a, 'A'],
    ['show', b, 'B'],
    ['end'],
    ['reach', 0.5, 'half'],
    ['end'],
  ]);
});
