import test from 'node:test';
import assert from 'node:assert/strict';
import {
  breeze,
  draught,
  drift,
  leftSky,
  letGo,
  loosePetal,
  openBlossom,
  openness,
  opens,
  presence,
  rests,
  skyCount,
  skyPetal,
  starsFor,
  tossPetals,
  twinkle,
} from '../src/components/petals/flight.ts';
import { petals } from '../src/config/petals.ts';

/** Random numbers that come out the same every time. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const seeds = Array.from({ length: 40 }, (_, seed) => seed);

test('a blossom opens before its five petals let go, one after another', () => {
  assert.ok(Math.abs(openness(0)) < 1e-9);
  assert.equal(openness(opens), 1);
  assert.equal(openness(9), 1);
  for (const seed of seeds) {
    const random = seeded(seed);
    const blossom = openBlossom(300, 200, 22, 1, random);
    const places = blossom.petals.map(({ angle }) => angle).sort((a, b) => a - b);
    assert.equal(places.length, 5);
    places.slice(1).forEach((angle, i) => {
      assert.ok(Math.abs(angle - places[i] - (Math.PI * 2) / 5) < 1e-9);
    });

    blossom.age = opens + rests - 0.01;
    assert.deepEqual(letGo(blossom, random), []);
    const gone = [];
    for (; blossom.petals.length > 0; blossom.age += 1 / 60) {
      assert.ok(blossom.age < 2, 'every petal goes in the end');
      gone.push(...letGo(blossom, random));
    }
    assert.equal(gone.length, 5);
    for (const petal of gone) {
      // From its place on the flower, outwards, and without a blink.
      const [dx, dy] = [petal.x - 300, petal.y - 200];
      assert.ok(Math.abs(Math.hypot(dx, dy) - petal.size / 2) < 1e-9);
      assert.ok(petal.vx * dx + petal.vy * dy > 0);
      assert.equal(presence(petal), 1);
    }
  }
});

test('petals sink, swinging to either side, however often the screen is drawn', () => {
  const fallen = (seed, rate) => {
    const petal = loosePetal(0, 0, 20, seeded(seed));
    const reached = { left: 0, right: 0 };
    for (let frame = 0; frame < 6 * rate; frame++) {
      drift(petal, 1 / rate, 0);
      reached.left = Math.min(reached.left, petal.vx);
      reached.right = Math.max(reached.right, petal.vx);
    }
    return { petal, reached };
  };
  for (const seed of seeds) {
    const { petal, reached } = fallen(seed, 60);
    assert.ok(petal.y > 120 && petal.y < 480, `it fell ${petal.y}`);
    assert.ok(Math.abs(petal.x) < 60, `with no wind it strayed ${petal.x}`);
    assert.ok(reached.left < -8 && reached.right > 8);
    for (const rate of [24, 120]) {
      const other = fallen(seed, rate).petal;
      assert.ok(Math.hypot(other.x - petal.x, other.y - petal.y) < 12, `${rate} a second`);
    }
  }
});

test('petals tossed up by a click rise, then fall like the rest', () => {
  for (const seed of seeds)
    for (const petal of tossPetals(0, 0, 4, 20, 2, seeded(seed))) {
      assert.ok(petal.vy < 0 && petal.size < 20 && petal.tone === 2);
      for (let frame = 0; frame < 180; frame++) drift(petal, 1 / 60, 0);
      assert.ok(petal.vy > 0 && Number.isFinite(petal.angle + petal.roll));
    }
});

test('the breeze always blows in from the sea, with a gust now and then', () => {
  const winds = Array.from({ length: 2600 }, (_, i) => breeze(i / 10));
  assert.ok(Math.min(...winds) >= 12);
  assert.ok(Math.max(...winds) > 55 && Math.max(...winds) <= 80);
  assert.ok(winds.filter((wind) => wind > 45).length < winds.length / 3);
});

test('petals come into a sky from upwind or above, cross it and leave', () => {
  for (const [width, height] of [
    [390, 620],
    [1440, 700],
    [2560, 900],
  ])
    for (const seed of seeds) {
      const random = seeded(seed);
      const petal = skyPetal(width, height, random, false);
      assert.ok(petal.x === -petal.size || petal.y === -petal.size);
      assert.ok(!leftSky(petal, width, height));
      let time = 0;
      let within = false;
      while (!leftSky(petal, width, height)) {
        drift(petal, 1 / 30, breeze(time));
        time += 1 / 30;
        within ||= petal.x > 0 && petal.x < width && petal.y > 0 && petal.y < height;
        assert.ok(time < 400, 'it does not stay for ever');
      }
      assert.ok(within, 'it was seen');
      assert.equal(presence(petal), 1);
      const first = skyPetal(width, height, random, true);
      assert.ok(first.x >= 0 && first.x <= width && first.y >= 0 && first.y <= height);
    }
});

test('leaves, seeds and snow cross a sky and leave it too, each in its own way', () => {
  const taken = {};
  for (const kind of ['maple', 'ginkgo', 'seed', 'crystal', 'flake', 'petal']) {
    let whole = 0;
    let sank = 0;
    for (const seed of seeds) {
      const random = seeded(seed);
      const thing = skyPetal(1440, 700, random, false, kind);
      const top = thing.y;
      let time = 0;
      while (!leftSky(thing, 1440, 700)) {
        drift(thing, 1 / 30, breeze(time));
        time += 1 / 30;
        assert.ok(time < 400, `a ${kind} does not stay for ever`);
      }
      whole += thing.size;
      sank += (thing.y - top) / time;
      // What hangs or is round shows its face all the way.
      if (kind === 'seed' || kind === 'flake') assert.equal(thing.roll, 0);
      if (kind === 'seed') assert.ok(Math.abs(thing.angle) < 1.2, `it hung at ${thing.angle}`);
    }
    taken[kind] = { size: whole / seeds.length, sinks: sank / seeds.length };
  }
  assert.ok(taken.flake.size < taken.crystal.size && taken.crystal.size < taken.maple.size);
  assert.ok(taken.seed.sinks < taken.petal.sinks / 2, 'a seed hardly sinks');
});

test('every season has petals, and no more in the air than a phone can draw', () => {
  for (const [season, carries] of Object.entries(petals.seasons)) {
    assert.ok(carries.petal > 0, season);
    const all = Object.values(carries).reduce((sum, share) => sum + share, 0);
    assert.ok(all >= 1 && all <= 2.5, `${season} has ${all} times as many`);
  }
});

test('narrow skies hold fewer petals, and 0 leaves a sky clear', () => {
  assert.equal(skyCount(24, 1440), 24);
  assert.equal(skyCount(24, 5120), skyCount(24, 1728));
  assert.ok(skyCount(24, 390) >= 6 && skyCount(24, 390) <= 12);
  for (const width of [320, 1440, 5120]) assert.equal(skyCount(0, width), 0);
});

test('a pointer sweeps along only the petals near it, and never flings one', () => {
  const pointer = { x: 100, y: 100, vx: 900, vy: -400 };
  const far = loosePetal(260, 100, 20, seeded(1));
  draught(far, pointer, 1 / 60);
  assert.deepEqual([far.vx, far.vy], [0, 0]);
  const near = loosePetal(120, 110, 20, seeded(1));
  draught(near, pointer, 1 / 60);
  assert.ok(near.vx > 0 && near.vy < 0);
  for (let frame = 0; frame < 600; frame++) draught(near, pointer, 1 / 60);
  assert.deepEqual([near.vx, near.vy], [300, -260]);
});

test('petals fade in, and out at the end of their lives', () => {
  const petal = loosePetal(0, 0, 20, seeded(3));
  const at = (age) => presence({ ...petal, age });
  assert.equal(at(0), 0);
  assert.equal(at(petal.life / 2), 1);
  assert.ok(at(petal.life - 0.5) > 0 && at(petal.life - 0.5) < 1);
  assert.equal(at(petal.life), 0);
  assert.equal(at(petal.life + 1), 0);
});

test('stars keep to the upper left of a sky, and never go out', () => {
  const stars = starsFor(200, seeded(7));
  assert.equal(stars.length, 200);
  for (const star of stars) {
    assert.ok(star.x >= 0 && star.x <= 0.62 && star.y >= 0 && star.y <= 0.6);
    for (let time = 0; time < 20; time += 0.5) {
      const light = twinkle(star, time);
      assert.ok(light >= 0.3 && light <= 1);
    }
  }
});
