import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { high, wide } from '../src/sky/framed.ts';

const sky = (file) => new URL(`../src/sky/${file}`, import.meta.url);

test('the cutout and its sky have a pixel for every pixel of the painting', async () => {
  for (const name of ['behind.webp', 'figure.webp']) {
    const { width, height, hasAlpha } = await sharp(await readFile(sky(name))).metadata();
    assert.deepEqual([width, height], [wide, high], name);
    assert.ok(hasAlpha, name);
  }
});

test('the light passes through the crescent and the little loop but catches the loose hair', async () => {
  const mask = await sharp(await readFile(sky('figure.webp')))
    .extractChannel('alpha')
    .raw()
    .toBuffer();
  assert.equal(mask[231 * wide + 1430], Math.round(0.28 * 255));
  assert.ok(mask[530 * wide + 1083] > 245);
  assert.ok(mask[620 * wide + 1005] > 245);
  assert.ok(mask[466 * wide + 1146] < 245);
});

test('the wind swings the figure alone and leaves the sky behind her', async () => {
  const wind = await readFile(sky('wind.ts'), 'utf8');
  const skyShader = wind.split('const main = ')[1].split('`;')[0];
  assert.match(skyShader, /texture\(behind,/);
  assert.doesNotMatch(skyShader, /swung\(|\$\{motion\}/);
  const figure = wind.split('const foreground = ')[1].split('`;')[0];
  assert.match(figure, /swung\(\)/);
  assert.match(figure, /texture\(cutout,/);
});
