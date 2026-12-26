import assert from 'node:assert/strict';
import test from 'node:test';
import { weathers } from '../src/config/weather.ts';
import { falling } from '../src/sky/falling.ts';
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

test('distant snow stays small, the canopy catches only its layer and a thaw frees the canvas', (t) => {
  // Each fill is a single pass at one depth. Keep the radii and positions for comparison.
  globalThis.Path2D = class {
    flakes = [];
    moveTo() {}
    arc(x, y, radius) {
      this.flakes.push({ x, y, radius });
    }
  };
  t.after(() => delete globalThis.Path2D);
  let seed = 7;
  t.mock.method(Math, 'random', () => (seed = (seed * 48271) % 2147483647) / 2147483647);
  const layer = () => ({
    passes: [],
    setTransform() {},
    clearRect() {},
    stroke() {},
    fill(path) {
      this.passes.push(path.flakes);
    },
  });
  const front = layer();
  const back = layer();
  const distant = { getContext: () => back, width: 0, height: 0 };
  const snow = falling(distant);
  const air = {
    paint: front,
    scale: 2,
    width: 390,
    height: 760,
    pictureHeight: 550,
    wind: 20,
    night: true,
    umbrella: { topAt: () => 0, covers: () => true, tips: [] },
  };
  snow.draw(air, weathers.heavySnow, 0, 0);
  assert.deepEqual([distant.width, distant.height], [780, 1100]);
  const [far] = back.passes;
  const [sheltered, near] = front.passes;
  assert.ok(far.length > near.length && near.length > 0);
  assert.equal(sheltered.length, 0);
  assert.ok(far.every(({ radius }) => radius < 0.8));
  assert.ok(near.every(({ radius }) => radius > 1 && radius < 2.1));

  air.pictureHeight = 610;
  snow.draw(air, weathers.heavySnow, 0.04, 0.04);
  assert.equal(distant.height, 1220);
  assert.ok(back.passes[1][0].y - far[0].y < front.passes[3][0].y - near[0].y);
  assert.ok(snow.draw(air, weathers.clear, 0.05, 0.09));
  assert.equal(snow.draw(air, weathers.clear, 20, 20), false);
  assert.deepEqual([distant.width, distant.height], [0, 0]);
});
