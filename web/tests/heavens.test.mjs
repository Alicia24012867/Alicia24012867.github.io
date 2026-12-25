import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { showers } from '../src/config/showers.ts';
import { tales } from '../src/config/stars.ts';
import { clockIn, clockText } from '../src/sky/hours.ts';
import { figures, homes, named } from '../src/stars/catalogue.ts';
import { lightOver, sunHeight, untilDark } from '../src/stars/daylight.ts';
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
import { london, placeName, readPlace } from '../src/stars/place.ts';
import { stars } from '../src/stars/starlight.ts';
import { tellOf } from '../src/stars/told.ts';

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
      new Date('2026-12-23T21:42:00Z'),
      london,
      {
        Sirius: [11.83, 137.4],
        Vega: [7.35, 328.53],
        Polaris: [52.11, 359.81],
        Sun: [-51.46, 303.6],
        Moon: [55.46, 122.7],
        Saturn: [24.68, 236.67],
      },
    ],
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

test('the sky is that of London until the visitor has said where they are', () => {
  assert.equal(placeName(london), 'London');
  // It is kept to the degree, and what is kept may be anything.
  assert.deepEqual(readPlace('25 122'), { north: 25, east: 122 });
  assert.equal(placeName(readPlace('25 122')), '25°\u00a0N\u00a0122°\u00a0E');
  assert.equal(placeName(readPlace('-34 -58')), '34°\u00a0S\u00a058°\u00a0W');
  for (const kept of [null, '', '25', '25 far', '91 0', '0 181'])
    assert.equal(readPlace(kept), undefined, String(kept));
  // Wherever the visitor is, its clocks show the time of London, in summer as well.
  const clock = clockIn(london.zone);
  for (const [time, shown] of [
    ['2026-12-25T00:07:00Z', '00:07'],
    ['2026-12-25T13:30:00Z', '13:30'],
    ['2027-06-21T12:00:00Z', '13:00'],
    ['2027-06-21T23:30:00Z', '00:30'],
  ])
    assert.equal(clockText(clock(new Date(time)), false).time, shown);
});

test('the light of a place is that of the sun over it', () => {
  const at = (time, place) => lightOver(new Date(time), place);
  // London in midwinter: the sun is up from 8:05 to 15:55.
  assert.ok(at('2026-12-23T12:00:00Z', london).night === 0);
  assert.ok(at('2026-12-23T16:05:00Z', london).gold > 0.5);
  assert.ok(at('2026-12-23T07:55:00Z', london).dawn > 0.8);
  assert.ok(at('2026-12-23T18:30:00Z', london).night === 1);
  // And in midsummer from 4:43 to 21:21 by its clocks, an hour ahead.
  assert.ok(at('2027-06-21T18:30:00Z', london).night === 0);
  assert.ok(at('2027-06-21T20:25:00Z', london).gold > 0.5);
  // The light changes without a jump, everywhere and all the year round.
  for (const place of [london, shanghai, sydney, { north: 78, east: 15 }])
    for (const day of ['2026-12-23', '2027-03-21', '2027-06-21']) {
      let last;
      for (let minute = 0; minute <= 1440; minute += 5) {
        const light = lightOver(new Date(Date.parse(day) + minute * 60_000), place);
        for (const name in light)
          assert.ok(!last || Math.abs(light[name] - last[name]) < 0.3, `${day} ${minute} ${name}`);
        last = light;
      }
    }
});

test('it is told how long it is until the stars are out', () => {
  const noon = new Date('2026-12-23T12:00:00Z');
  const wait = untilDark(noon, london);
  assert.ok(wait > 300 && wait < 345, `${wait} minutes from noon`);
  assert.ok(sunHeight(new Date(noon.getTime() + wait * 60_000), london) < -12);
  assert.equal(untilDark(night, shanghai), 0);
  // On Spitsbergen there is no night in June, and no day in December.
  assert.equal(untilDark(new Date('2027-06-21T12:00:00Z'), { north: 78, east: 15 }), undefined);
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
  for (const [star, name, years] of named) {
    assert.ok(stars[star] && years > 0, name);
    assert.ok(homes[star], name + ' has no constellation');
  }
  // Each story belongs to a star, and the face that their Chinese names stand in stays small.
  const names = new Set(named.map(([, name]) => name));
  for (const name of Object.keys(tales)) assert.ok(names.has(name), name);
  const face = new URL('../public/fonts/fandol-kai/stars.woff2', import.meta.url);
  assert.ok(statSync(face).size < 80_000);
});

test('the stars tell where they belong, how far they are, their story and where to read more', () => {
  assert.deepEqual(tellOf({ kind: 'star', star: starCalled('Sirius') }, night), {
    name: 'Sirius',
    chinese: '天狼',
    facts: 'in Canis Major · 8.6 light-years · mag −1.4',
    light: 'The light you see set out in 2018.',
    tale: tales.Sirius[1],
    more: 'https://en.wikipedia.org/wiki/Sirius',
  });
  const moon = tellOf({ kind: 'moon' }, night);
  assert.equal(moon.facts, 'Full moon · 1.3 light-seconds away');
  assert.equal(moon.more, 'https://en.wikipedia.org/wiki/Moon');
  assert.match(
    tellOf({ kind: 'planet', planet: 'Jupiter' }, night).facts,
    /^(3[3-9]|4\d|5[0-4]) light-minutes away · \d+\.\d AU$/,
  );

  // Every named star, planet, sun, moon and shower carries both lore and a valid Wikipedia link.
  const things = [
    ...named.map(([star]) => ({ kind: 'star', star })),
    ...planets.map((planet) => ({ kind: 'planet', planet })),
    ...showers.map((_, shower) => ({ kind: 'shower', shower })),
    { kind: 'sun' },
    { kind: 'moon' },
  ];
  for (const thing of things) {
    const told = tellOf(thing, night);
    assert.ok(told.tale && told.tale.length >= 30, `${told.name} has no story`);
    assert.match(told.more, /^https:\/\/en\.wikipedia\.org\/wiki\/[^\s]+$/, told.name);
  }
  // Ambiguous names point to the celestial body rather than an unrelated topic.
  assert.equal(
    tellOf({ kind: 'planet', planet: 'Mercury' }, night).more,
    'https://en.wikipedia.org/wiki/Mercury_(planet)',
  );
  assert.equal(
    tellOf({ kind: 'star', star: starCalled('Peacock') }, night).more,
    'https://en.wikipedia.org/wiki/Alpha_Pavonis',
  );
  assert.equal(
    tellOf({ kind: 'star', star: starCalled('Ran') }, night).more,
    'https://en.wikipedia.org/wiki/Epsilon_Eridani',
  );
  assert.equal(
    tellOf({ kind: 'star', star: starCalled('Eltanin') }, night).more,
    'https://en.wikipedia.org/wiki/Gamma_Draconis',
  );
});
