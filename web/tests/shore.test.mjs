import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { mountShore } from '../sites/home/shore.ts';

function stubGlobals(t, overrides) {
  for (const [key, value] of Object.entries(overrides)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
}

test('the shore holds off fetching sea.webp during initial load and loads within 1.5 screens after', async (t) => {
  const observers = [];
  const images = [];
  const win = new EventTarget();
  const doc = { readyState: 'interactive' };

  stubGlobals(t, {
    window: win,
    document: doc,
    getComputedStyle: () => ({
      getPropertyValue: (name) => (name === '--sea' ? 'url(/assets/sea.webp)' : ''),
    }),
    IntersectionObserver: class {
      constructor(callback, options) {
        this.callback = callback;
        this.rootMargin = options?.rootMargin;
        this.disconnected = false;
        observers.push(this);
      }
      observe(target) {
        this.target = target;
      }
      disconnect() {
        this.disconnected = true;
      }
      trigger(isIntersecting) {
        if (!this.disconnected) this.callback([{ isIntersecting, target: this.target }]);
      }
    },
    Image: class {
      src = '';
      fetchPriority = '';
      naturalWidth = 100;
      constructor() {
        images.push(this);
      }
      decode() {
        return Promise.resolve();
      }
    },
  });

  const place = { dataset: {} };
  const stop = mountShore(place);

  // Before load, only a 0px observer is active so an off-screen shore does not block load.
  assert.equal(observers.length, 1);
  assert.equal(observers[0].rootMargin, '0px');
  observers[0].trigger(false);
  assert.equal(images.length, 0);
  assert.equal(place.dataset.sea, undefined);

  // Once load fires, the observer widens to 1.5 screens.
  win.dispatchEvent(new Event('load'));
  assert.equal(observers.length, 2);
  assert.equal(observers[0].disconnected, true);
  assert.equal(observers[1].rootMargin, '150% 0px');
  assert.equal(images.length, 0);

  // Entering the 1.5-screen margin fetches at low priority and reveals once decoded.
  observers[1].trigger(true);
  assert.equal(images.length, 1);
  assert.equal(images[0].src, '/assets/sea.webp');
  assert.equal(images[0].fetchPriority, 'low');
  await Promise.resolve();
  assert.equal(place.dataset.sea, 'here');
  stop();
});

test('the shore still appears with JavaScript off and stays hidden in print', async () => {
  const css = await readFile(new URL('../src/sky/shore.css', import.meta.url), 'utf8');
  assert.match(
    css,
    /@media \(scripting: none\)\s*\{[\s\S]*?\.sea-view\s*\{[\s\S]*?opacity:\s*1;[\s\S]*?\.sea\s*\{[\s\S]*?background:\s*var\(--sea\)/,
  );
  assert.match(css, /@media print\s*\{[\s\S]*?\.shore\s*\{[\s\S]*?display:\s*none;/);
});
