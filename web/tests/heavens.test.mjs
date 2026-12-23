import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { tales } from '../src/config/stars.ts';
import { growBranch } from '../src/stars/branch.ts';
import { byAge, figures, homes, named } from '../src/stars/catalogue.ts';
import {
  bearingOf,
  direction,
  dot,
  heightOf,
  lowered,
  moonPlace,
  overhead,
  planetPlace,
  planets,
  stepTowards,
  sunPlace,
  turned,
} from '../src/stars/heavens.ts';
import { whereabouts } from '../src/stars/place.ts';
import { stars } from '../src/stars/starlight.ts';
import {
  bestSeen,
  birthdayLine,
  birthdayStar,
  eveningsOf,
  tellOf,
  whereToLook,
} from '../src/stars/told.ts';

const degrees = (a, b) => (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI;
const shanghai = { north: 31.23, east: 121.47 };
const sydney = { north: -33.87, east: 151.21 };
const night = new Date('2026-12-23T14:14:00Z');
const starCalled = (name) => named.find(([, called]) => called === name)[0];

test('the lit side of the moon looks to the sun over the shortest way across the sky', () => {
  // Degrees clockwise from straight up over Taipei, as astropy 7.1 gives them.
  const taipei = { north: 25.03, east: 121.56 };
  for (const [time, known] of [
    ['2026-12-14T18:12:00+08:00', 149],
    ['2026-12-17T14:00:00+08:00', 52],
    ['2026-12-17T18:36:00+08:00', 135],
    // Near overhead, with the sun far below the other side of the horizon.
    ['2026-12-20T19:30:00+08:00', 46],
    ['2026-12-24T21:30:00+08:00', -153],
    ['2026-12-31T04:30:00+08:00', -143],
  ]) {
    const date = new Date(time);
    const over = overhead(date, taipei);
    const moon = moonPlace(date);
    const step = stepTowards(moon, sunPlace(date));
    assert.ok(Math.abs(dot(step, step) - 1) < 1e-9);
    const [here, there] = [turned(over, moon), turned(over, step)];
    const up = heightOf(there) - heightOf(here);
    const turn = ((bearingOf(there) - bearingOf(here) + 540) % 360) - 180;
    const right = turn * Math.cos((heightOf(here) * Math.PI) / 180);
    const lean = (Math.atan2(right, up) * 180) / Math.PI;
    assert.ok(Math.abs(lean - known) < 5, `${time}: ${lean} for ${known}`);
  }
});

test('the sky stands as astronomers have it, by day and night, north and south', () => {
  // Heights and bearings as astropy 7.1 gives them, without the air's bending of light.
  const known = [
    [night, shanghai, { Sirius: [31.71, 140.41], Vega: [-13.77, 334.58], Sun: [-66.69, 283.43] }],
    [night, shanghai, { Moon: [74.22, 99.06], Mars: [2.22, 78.31], Jupiter: [13.43, 82.3] }],
    [night, shanghai, { Mercury: [-71.79, 287.18], Venus: [-62.17, 55.27] }],
    [
      new Date('2031-03-02T18:30:00Z'),
      sydney,
      {
        Vega: [3.61, 37.0],
        Moon: [-52.95, 260.73],
        Saturn: [-71.69, 218.76],
        Mars: [71.32, 350.69],
      },
    ],
  ];
  for (const [date, place, sights] of known) {
    const over = overhead(date, place);
    for (const [name, [height, bearing]] of Object.entries(sights)) {
      const at =
        name === 'Sun'
          ? sunPlace(date)
          : name === 'Moon'
            ? moonPlace(date)
            : planets.includes(name)
              ? planetPlace(name, date).at
              : stars[starCalled(name)].at;
      let ground = turned(over, at);
      if (name === 'Moon') ground = lowered(ground);
      const there = direction(bearing, height);
      const here = direction(bearingOf(ground), heightOf(ground));
      assert.ok(degrees(there, here) < 0.15, `${name} is ${degrees(there, here).toFixed(2)}° off`);
    }
  }
});

test('a place is known by the time zone alone, and none is guessed at', () => {
  const at = whereabouts('Asia/Shanghai', -480);
  assert.equal(at.city, 'Shanghai');
  assert.ok(Math.abs(at.north - 31.2) < 1 && Math.abs(at.east - 121.5) < 1);
  assert.equal(whereabouts('America/New_York', 300).city, 'New York');
  assert.ok(whereabouts('Australia/Sydney', -660).north < -30);
  const somewhere = whereabouts('Mars/Olympus', 180);
  assert.equal(somewhere.city, undefined);
  assert.equal(Math.round(somewhere.east), -45);
});

test('the catalogue holds together', () => {
  assert.ok(stars.length > 1500);
  for (let i = 1; i < stars.length; i++)
    assert.ok(stars[i].magnitude >= stars[i - 1].magnitude - 0.051, 'not the brightest first');
  for (const { at, hue } of stars) {
    assert.ok(Math.abs(Math.hypot(...at) - 1) < 1e-9);
    assert.ok(hue >= 0);
  }
  for (const [name, chains] of figures)
    for (const star of chains.split(/[ -]/))
      assert.ok(stars[parseInt(star, 16)], `${name} has a star that is not there`);
  for (const [star, name, years] of [...named, ...byAge]) {
    assert.ok(stars[star] && years > 0, name);
    assert.ok(homes[star], name + ' has no constellation');
  }
  // Each story belongs to a star, and the face that their Chinese names stand in stays small.
  const names = new Set([...named, ...byAge].map(([, name]) => name));
  for (const name of Object.keys(tales)) assert.ok(names.has(name), name);
  const face = new URL('../public/fonts/fandol-kai/stars.woff2', import.meta.url);
  assert.ok(statSync(face).size < 80_000);
});

test('what is written makes blossoms of five, and the last has room for more', () => {
  const over = overhead(night, shanghai);
  for (const count of [0, 1, 4, 5, 6, 23]) {
    const blossoms = growBranch(count, { bearing: 180, height: 40, over });
    assert.equal(blossoms.length, Math.floor(count / 5) + 1);
    const petals = blossoms.flatMap((blossom) => blossom.petals);
    const written = petals.filter((petal) => petal.document !== undefined);
    assert.deepEqual(
      written.map((petal) => petal.document),
      Array.from({ length: count }, (_, i) => i),
    );
    assert.ok(petals.length > written.length);
    for (const { heart, petals } of blossoms)
      for (const { tip } of petals) assert.ok(degrees(heart, tip) < 7);
    // No two lie on each other.
    for (const a of blossoms)
      for (const b of blossoms) assert.ok(a === b || degrees(a.heart, b.heart) > 12);
  }
});

test('everyone has a birthday star that rises where they are', () => {
  for (const place of [shanghai, sydney, { north: 64, east: -22 }])
    for (let born = 1915; born <= 2021; born++) {
      const found = birthdayStar(born, night, place, stars);
      assert.ok(Math.abs(found.year - born) <= 5, `${born}: ${found.year}`);
      assert.ok(bestSeen(stars[found.star].at, night, place), `${born} never rises`);
      assert.match(birthdayLine(found, born), new RegExp(`^Its light set out in ${found.year}, `));
    }
  assert.match(birthdayLine({ year: 2001 }, 2001), /the year you were born, /);
  assert.match(birthdayLine({ year: 2002 }, 2001), /the year you turned one\./);
  assert.match(birthdayLine({ year: 2000 }, 2001), /the year before you were born\./);
  assert.match(birthdayLine({ year: 1999 }, 2001), /2 years before you were born\./);
  assert.match(birthdayLine({ year: 2004 }, 2001), /the year you turned 3\./);
});

test('it is told when and where to look, and in which evenings', () => {
  const { at } = stars[starCalled('Sirius')];
  const best = bestSeen(at, night, shanghai);
  assert.ok(best.dark && best.height > 35);
  const then = new Date(night.getTime() + best.wait * 60_000);
  assert.equal(whereToLook(at, then, shanghai), 'half way up in the south-east');
  assert.equal(eveningsOf(at, night, shanghai), 'February');
  // In midsummer it is up with the sun.
  assert.equal(bestSeen(at, new Date('2026-07-05T12:00:00Z'), shanghai).dark, false);
  assert.equal(bestSeen(direction(0, -80), night, shanghai), undefined);
});

test('the stars tell where they belong, how far they are and when their light set out', () => {
  assert.deepEqual(tellOf({ kind: 'star', star: starCalled('Sirius') }, night), {
    name: 'Sirius',
    chinese: '天狼',
    facts: 'in Canis Major · 8.6 light-years away',
    light: 'The light you see set out in 2018.',
    tale: tales.Sirius[1],
  });
  const moon = tellOf({ kind: 'moon' }, night);
  assert.equal(moon.facts, 'Full moon');
  assert.match(
    tellOf({ kind: 'planet', planet: 'Jupiter' }, night).facts,
    /^(3[3-9]|4\d|5[0-4]) l/,
  );
  const nameless = byAge.find(([star]) => !named.some(([other]) => other === star));
  assert.match(tellOf({ kind: 'star', star: nameless[0] }, night).tale, /no name yet/);
});
