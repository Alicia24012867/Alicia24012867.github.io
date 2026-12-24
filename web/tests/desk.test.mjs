import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const file = (name) => new URL(`../src/desk/${name}`, import.meta.url);

test('the weather over the desk keeps to what is outside the window of its paintings', async () => {
  const [day, night, view] = await Promise.all(
    ['desk-day.webp', 'desk-night.webp', 'desk-window.webp'].map(async (name) =>
      sharp(await readFile(file(name))),
    ),
  );
  const [bright, dark, { width, height }] = await Promise.all(
    [day, night, view].map((picture) => picture.metadata()),
  );
  const again = 'run scripts/window.py again';
  assert.deepEqual([bright.width, dark.width, dark.height], [width, width, bright.height], again);
  for (const name of ['desk-window.css', 'DeskWindow.tsx'])
    assert.ok((await readFile(file(name), 'utf8')).includes(`/ ${height}`), `${name}: ${again}`);

  const clear = await view.extractChannel('alpha').raw().toBuffer();
  const at = (x, y) => clear[Math.round(y) * width + Math.round(x)];
  // The sky, the sea and a pane of the open casement; the curtain, the lamp, the laptop and a petal.
  for (const [x, y] of [
    [0.6, 0.1],
    [0.6, 0.7],
    [0.186, 0.6],
  ])
    assert.equal(at(x * width, y * height), 255, `${x}, ${y} is outside`);
  for (const [x, y] of [
    [0.05, 0.3],
    [0.13, 0.8],
    [0.3, 0.95],
    [0.875, 0.78],
  ])
    assert.equal(at(x * width, y * height), 0, `${x}, ${y} is in the room`);
});
