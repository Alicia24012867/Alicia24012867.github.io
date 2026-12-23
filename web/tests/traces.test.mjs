import assert from 'node:assert/strict';
import test from 'node:test';
import { weathers } from '../src/config/weather.ts';
import { dry, restoreTraces, tracesAt } from '../src/sky/traces.ts';

test('mist clouds the glass, rain beads, and only a downpour leaves pools', () => {
  const fog = tracesAt(dry(0), weathers.fog, 10_000);
  assert.deepEqual(fog, { ...dry(10_000), glass: weathers.fog.fog });
  const rain = tracesAt(fog, weathers.rain, 30_000);
  assert.equal(rain.water, weathers.rain.rain);
  assert.equal(rain.pools, 0);
  const wet = tracesAt(rain, weathers.heavyRain, 60_000);
  assert.equal(wet.pools, 1);
  const clearing = tracesAt(wet, weathers.clear, 100_000);
  assert.equal(clearing.glass, 0);
  assert.ok(clearing.water > 0 && clearing.water < clearing.pools && clearing.pools < 1);
  assert.deepEqual(tracesAt(wet, weathers.clear, 180_000), dry(180_000));
});

test('snow builds gradually, melts faster in rain and can mix with rain', () => {
  const dusting = tracesAt(dry(0), weathers.heavySnow, 12_000);
  assert.ok(dusting.snow > 0 && dusting.snow < 1);
  const deep = tracesAt(dusting, weathers.heavySnow, 60_000);
  assert.equal(deep.snow, 1);
  assert.ok(tracesAt(deep, weathers.clear, 100_000).snow > 0);
  assert.equal(tracesAt(deep, weathers.rain, 100_000).snow, 0);
  const sleet = tracesAt(dry(0), weathers.sleet, 100_000);
  assert.ok(sleet.water > 0 && sleet.snow > 0);
});

test('navigation keeps the same levels and an expired spell stops adding rain', () => {
  const weather = weathers.heavyRain;
  const during = restoreTraces(dry(0), weather, 20_000, 10_000);
  assert.deepEqual(tracesAt(during, weather, 20_000), tracesAt(dry(0), weather, 20_000));
  const after = restoreTraces(dry(0), weather, 20_000, 30_000);
  assert.ok(after.pools > 0 && after.pools < tracesAt(dry(0), weather, 20_000).pools);
  assert.deepEqual(restoreTraces(dry(0), weather, 20_000, 240_000), dry(240_000));
  for (const invalid of [undefined, {}, null, dry(15_000), { ...dry(0), snow: -1 }])
    assert.deepEqual(restoreTraces(invalid, weather, 20_000, 10_000), dry(10_000));
});
