import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { postcards } from '../src/config/postcards.ts';
import {
  dayOf,
  draftKey,
  keepDraft,
  limits,
  mailOf,
  readDraft,
  writtenAt,
} from '../src/postcard/draft.ts';

const file = (path) => new URL('../' + path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const storeOf = (kept) => {
  const map = new Map(kept === undefined ? [] : [[draftKey, kept]]);
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
};

test('every postcard has a stamp, a painting, and a line of its own', () => {
  assert.equal(new Set(postcards.map(({ line }) => line)).size, postcards.length);
  const paintings = read('src/postcard/paintings.ts');
  for (const { stamp } of postcards) {
    for (const size of ['', '-small'])
      assert.ok(existsSync(file(`src/postcard/stamps/${stamp}${size}.webp`)), stamp + size);
    assert.match(paintings, new RegExp(`\\b${stamp}: \\{ src:`));
  }
});

test('a draft is kept in the tab, and what cannot be read begins an empty card', () => {
  const store = storeOf();
  const empty = { picture: 'her', words: '', name: '' };
  assert.deepEqual(readDraft(store), empty);
  assert.deepEqual(readDraft(undefined), empty);
  const draft = { picture: 'lamp', words: 'Dear Alicia,\n你好', name: 'Mori' };
  keepDraft(store, draft);
  assert.deepEqual(readDraft(store), draft);
  for (const broken of ['{', 'null', '[]', '7', '{"picture":"nowhere","words":3,"name":null}'])
    assert.deepEqual(readDraft(storeOf(broken)), empty, broken);
  const long = JSON.stringify({ picture: 'her', words: 'a'.repeat(900), name: 'b'.repeat(90) });
  assert.equal(readDraft(storeOf(long)).words.length, limits.words);
  assert.equal(readDraft(storeOf(long)).name.length, limits.name);
  // A full or forbidden store loses nothing on the card.
  assert.doesNotThrow(() =>
    keepDraft({ setItem: () => assert.fail('full'), getItem: () => null }, draft),
  );
});

test('a saved card is named by the day of the visitor’s calendar', () => {
  assert.equal(dayOf(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  assert.equal(dayOf(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('an email carries the words, the name and the hour, and nothing in them breaks its address', () => {
  const date = new Date(2026, 11, 24, 8, 5);
  const written = writtenAt(date, 'Light snow');
  assert.equal(written.length, 2);
  assert.match(written[0], /December 24, 2026/);
  assert.match(written[1], /8:05.*Light snow/);
  const words = 'Tea & snow?\nsubject=no#1 100%';
  const mail = mailOf({ picture: 'her', words, name: ' Mori ' }, written, 'someone@example.com');
  const url = new URL(mail);
  assert.equal(url.protocol + url.pathname, 'mailto:someone@example.com');
  assert.equal(url.hash, '');
  assert.deepEqual([...url.searchParams.keys()], ['subject', 'body']);
  assert.equal(url.searchParams.get('subject'), 'A postcard from Mori');
  const lines = url.searchParams.get('body').split('\r\n');
  assert.deepEqual(lines.slice(0, 4), ['Tea & snow?', 'subject=no#1 100%', '', '— Mori']);
  assert.ok(lines.includes(written[1]));
  const unsigned = new URL(mailOf({ picture: 'her', words, name: ' ' }, written, 'a@example.com'));
  assert.equal(unsigned.searchParams.get('subject'), 'A postcard for you');
  assert.doesNotMatch(unsigned.searchParams.get('body'), /—/);
});
