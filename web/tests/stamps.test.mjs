import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { chosen, pictures } from '../src/config/stamps.ts';
import {
  dayOf,
  keepMark,
  keptMarks,
  marksKey,
  marksLimit,
  pictureOf,
} from '../src/stamps/marks.ts';

/** A browser's storage, or one that is full. */
const storage = (value, full = false) => ({
  value,
  getItem(key) {
    assert.equal(key, marksKey);
    return this.value ?? null;
  },
  setItem(key, next) {
    assert.equal(key, marksKey);
    if (full) throw new DOMException('full', 'QuotaExceededError');
    this.value = next;
  },
});

test('every picture of a stamp is there in both sizes, and no others', () => {
  const files = readdirSync(new URL('../src/stamps/pictures', import.meta.url));
  assert.deepEqual(
    files.filter((file) => file.endsWith('.webp')).sort(),
    pictures.flatMap((name) => [`${name}.webp`, `${name}-small.webp`]).sort(),
  );
});

test('a text has the picture chosen for it, or one of its own that stays', () => {
  for (const [path, picture] of Object.entries(chosen)) {
    assert.match(path, /^\/(blog|notes)\/.+\/$/);
    assert.ok(pictures.includes(picture), picture);
    assert.equal(pictureOf(path), picture);
  }
  const given = new Set();
  for (let i = 0; i < 200; i++) {
    const picture = pictureOf(`/blog/a-letter-${i}/`);
    assert.equal(picture, pictureOf(`/blog/a-letter-${i}/`));
    given.add(picture);
  }
  assert.equal(given.size, pictures.length);
  // The names every object has are no choices.
  assert.ok(pictures.includes(pictureOf('constructor')));
  assert.ok(pictures.includes(pictureOf('/blog/写在/')));
});

test('a mark is kept with its day, and the first one stays', () => {
  const store = storage();
  assert.deepEqual(keptMarks(store), {});
  assert.deepEqual(keepMark(store, '/blog/a/', '2026-12-23'), { '/blog/a/': '2026-12-23' });
  keepMark(store, '/blog/b/', '2026-12-24');
  keepMark(store, '/blog/a/', '2027-01-01');
  assert.deepEqual(keptMarks(store), { '/blog/a/': '2026-12-23', '/blog/b/': '2026-12-24' });
});

test('the day is that of the visitor’s calendar', () => {
  assert.equal(dayOf(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  assert.equal(dayOf(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('what cannot be read counts as no mark', () => {
  for (const value of ['', 'no', '3', 'null', '[]', '["/blog/a/"]'])
    assert.deepEqual(keptMarks(storage(value)), {}, value);
  assert.deepEqual(
    keptMarks(
      storage(
        '{"/a/":"2026-12-23","/b/":5,"/c/":null,"/d/":"2026-99-99","/e/":"yesterday","/f/":{}}',
      ),
    ),
    { '/a/': '2026-12-23' },
  );
  assert.deepEqual(keptMarks(undefined), {});
});

test('a mark is given even where nothing can be kept', () => {
  assert.deepEqual(keepMark(storage(undefined, true), '/a/', '2026-12-23'), {
    '/a/': '2026-12-23',
  });
  assert.deepEqual(keepMark(undefined, '/a/', '2026-12-23'), { '/a/': '2026-12-23' });
});

test('past the limit the oldest marks go', () => {
  const store = storage();
  for (let i = 0; i < marksLimit + 3; i++) keepMark(store, `/blog/${i}/`, '2026-12-23');
  const kept = Object.keys(keptMarks(store));
  assert.equal(kept.length, marksLimit);
  assert.equal(kept[0], '/blog/3/');
  assert.equal(kept.at(-1), `/blog/${marksLimit + 2}/`);
});
