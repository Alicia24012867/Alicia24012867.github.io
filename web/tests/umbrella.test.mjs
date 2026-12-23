import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const numbers = (text, pattern) => text.match(pattern).slice(1).map(Number);

test('the umbrella has one place in the picture: where it is painted, shown, and rained on', async () => {
  const [script, place, styles] = await Promise.all(
    ['scripts/umbrella.py', 'src/sky/umbrella.ts', 'src/sky/painted.css'].map(read),
  );
  const [left, top, right, bottom] = numbers(
    script,
    /LEFT, TOP, RIGHT, BOTTOM = (-?\d+), (-?\d+), (-?\d+), (-?\d+)/,
  );
  const [x, y, width, height] = numbers(
    place,
    /box = \{ x: (-?\d+), y: (-?\d+), width: (\d+), height: (\d+) \}/,
  );
  assert.deepEqual([x, y, x + width, y + height], [left, top, right, bottom]);
  // The styles have it twice: for the umbrella, and for what is left out behind it.
  for (const [length, times] of [
    [`var(--left) + ${x} * var(--one)`, 2],
    [`var(--top) - ${-y} * var(--one)`, 2],
    [`calc(${width} * var(--one))`, 2],
    [`calc(${height} * var(--one))`, 2],
  ])
    assert.equal(styles.split(length).length - 1, times, length);
});

test('the tips of the umbrella lie in its picture, from one side to the other', async () => {
  const place = await read('src/sky/umbrella.ts');
  const [x, y, width, height] = numbers(
    place,
    /box = \{ x: (-?\d+), y: (-?\d+), width: (\d+), height: (\d+) \}/,
  );
  for (const edge of ['over', 'under']) {
    const list = place.split(`const ${edge} = [`)[1].split('] as const')[0];
    const tips = [...list.matchAll(/\[(-?\d+), (-?\d+)\]/g)].map(([, a, b]) => [+a, +b]);
    assert.ok(tips.length >= 4, edge);
    for (const [a, b] of tips)
      assert.ok(a > x && a < x + width && b > y && b < y + height, `${edge}: ${a}, ${b}`);
    // The rain asks between which two of them it falls.
    assert.deepEqual(
      tips.map(([a]) => a),
      tips.map(([a]) => a).sort((one, other) => one - other),
      edge,
    );
  }
});
