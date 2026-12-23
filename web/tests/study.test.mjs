import test from 'node:test';
import assert from 'node:assert/strict';
import {
  batches,
  particleCount,
  Water,
  waveSpeed,
  example,
  train,
  pixels,
} from '../src/study/experiments.ts';
import { toggle, readCollection } from '../src/study/collection.ts';
import { isAlbumHash } from '../src/config/album.ts';
import { letters, localDay } from '../src/config/letters.ts';

test('the wave solver holds still without input, propagates a pulse symmetrically and stays bounded', () => {
  const bay = new Water();
  bay.step(12, 0);
  assert.ok(bay.height.every((h) => h === 0));
  bay.drop(0.5);
  const peak = bay.height[90];
  for (let i = 0; i < 15; i++) bay.step(12, 0);
  assert.ok(bay.height[90] < peak);
  assert.ok(bay.height[82] > 0.5);
  assert.ok(Math.abs(bay.height[82] - bay.height[98]) < 1e-12);
  for (const depth of [2, 12, 25]) {
    const ocean = new Water();
    assert.ok(waveSpeed(depth) * 0.05 < 1);
    for (let i = 0; i < 1500; i++) ocean.step(depth, 2);
    assert.ok(ocean.height.every((h) => Math.abs(h) < 5));
  }
});
test('the simulated launch covers every particle with the selected warp count', () => {
  for (const warps of [1, 2, 4, 8, 16, 32]) {
    assert.equal(batches(warps) * 32 * warps, particleCount);
  }
});
test('sketches are translation independent and the learned labels follow training', () => {
  const cross = example(true),
    ring = example(false);
  const transformed = pixels(cross.map((s) => s.map((p) => ({ x: p.x / 2 + 9, y: p.y / 2 + 8 }))));
  assert.ok(pixels(cross).every((x, i) => Math.abs(x - transformed[i]) < 1e-12));
  for (const reverse of [false, true]) {
    const model = train([
      { drawing: cross, cross: !reverse },
      { drawing: ring, cross: reverse },
    ]);
    assert.equal(model(example(false, 0.86)) > 0.5, reverse);
    assert.equal(model(cross) > 0.5, !reverse);
  }
});
test('journal entries round-trip, toggle by identity and keep distinct photos', () => {
  const line = { kind: 'Line', title: 'A memory' };
  const photo = {
    kind: 'Photo',
    title: 'A memory',
    href: '/blog/moments/#album/a',
    image: '/assets/a.jpeg',
  };
  const second = { ...photo, href: '/blog/moments/#album/b' };
  const entries = [line, photo, second].reduce(toggle, []);
  assert.deepEqual(readCollection(null), []);
  assert.deepEqual(toggle(readCollection(JSON.stringify(entries)), photo), [second, line]);
  for (const invalid of [
    { ...line, href: 'https://example.com/' },
    { ...photo, image: '//other.site/file' },
    { ...photo, href: 'javascript:alert(1)' },
  ]) {
    assert.throws(() => readCollection(JSON.stringify([invalid])));
  }
});
test('the cover and individual photographs have separate addresses from the blog post', () => {
  for (const hash of ['#album', '#album/1fxpmcr']) assert.ok(isAlbumHash(hash));
  for (const hash of ['#albums', '#album/', '#main', '#album/1/more', ''])
    assert.equal(isAlbumHash(hash), false);
});
test('envelopes follow the local calendar including a year boundary', () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(localDay(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
  for (const letter of letters) {
    assert.ok(letter.opens >= letter.written);
    for (const date of [letter.opens, letter.written])
      assert.equal(new Date(date).toISOString().slice(0, 10), date);
  }
});
