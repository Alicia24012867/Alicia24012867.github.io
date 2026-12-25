import assert from 'node:assert/strict';
import test from 'node:test';
import { weathers } from '../src/config/weather.ts';
import { bare, restoreSnow, snowAt } from '../src/sky/snow.ts';

test('snow builds gradually, melts in time, and faster in rain', () => {
  const dusting = snowAt(bare(0), weathers.heavySnow, 12_000);
  assert.ok(dusting.depth > 0 && dusting.depth < 1);
  const deep = snowAt(dusting, weathers.heavySnow, 60_000);
  assert.equal(deep.depth, 1);
  assert.ok(snowAt(deep, weathers.clear, 100_000).depth > 0);
  assert.equal(snowAt(deep, weathers.rain, 100_000).depth, 0);
  assert.ok(snowAt(bare(0), weathers.sleet, 100_000).depth > 0);
  assert.equal(snowAt(bare(0), weathers.rain, 100_000).depth, 0);
});

test('navigation keeps the snow, and an expired spell stops adding to it', () => {
  const weather = weathers.heavySnow;
  const during = restoreSnow(bare(0), weather, 20_000, 10_000);
  assert.deepEqual(snowAt(during, weather, 20_000), snowAt(bare(0), weather, 20_000));
  const after = restoreSnow(bare(0), weather, 20_000, 30_000);
  assert.ok(after.depth > 0 && after.depth < snowAt(bare(0), weather, 20_000).depth);
  assert.deepEqual(restoreSnow(bare(0), weather, 20_000, 240_000), bare(240_000));
  for (const invalid of [undefined, {}, null, bare(15_000), { at: 0, depth: -1 }, { at: 0 }])
    assert.deepEqual(restoreSnow(invalid, weather, 20_000, 10_000), bare(10_000));
});
