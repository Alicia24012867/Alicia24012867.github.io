import assert from 'node:assert/strict';
import test from 'node:test';
import { showers } from '../src/config/showers.ts';
import { skyMood } from '../src/home/skyMood.ts';
import { festivalOf, hasTree } from '../src/sky/festivals.ts';
import { showerOf } from '../src/sky/showers.ts';
import { skipsFrom } from '../src/sky/skips.ts';
import { dot } from '../src/stars/heavens.ts';
import { meteorFrom, radiantOf } from '../src/stars/meteors.ts';

const at = (year, month, day, hours = 21, minutes = 0) =>
  new Date(year, month - 1, day, hours, minutes);
/** The same chances every time. */
const chances = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('a festive night lasts from the dark until one in the morning', () => {
  // New Year's Eve and New Year's Day, and the nights that they begin.
  assert.equal(festivalOf(at(2026, 12, 31, 18, 30)), undefined);
  assert.equal(festivalOf(at(2026, 12, 31, 19)), 'fireworks');
  assert.equal(festivalOf(at(2027, 1, 1, 0, 0)), 'fireworks');
  assert.equal(festivalOf(at(2027, 1, 1, 0, 59)), 'fireworks');
  assert.equal(festivalOf(at(2027, 1, 1, 1)), undefined);
  assert.equal(festivalOf(at(2027, 1, 1, 12)), undefined);
  assert.equal(festivalOf(at(2027, 1, 1, 20)), 'fireworks');
  assert.equal(festivalOf(at(2027, 1, 2, 0, 30)), 'fireworks');
  assert.equal(festivalOf(at(2027, 1, 2, 20)), undefined);
  assert.equal(festivalOf(at(2026, 12, 30, 23)), undefined);
  // The Lunar New Year moves, and is let in on the evening before it.
  assert.equal(festivalOf(at(2027, 2, 4)), undefined);
  assert.equal(festivalOf(at(2027, 2, 5)), 'fireworks');
  assert.equal(festivalOf(at(2027, 2, 6)), 'fireworks');
  assert.equal(festivalOf(at(2028, 2, 6)), undefined);
  assert.equal(festivalOf(at(2028, 1, 25)), 'fireworks');
  // Lanterns go up on the Lantern Festival and at Mid-Autumn.
  assert.equal(festivalOf(at(2027, 2, 20)), 'lanterns');
  assert.equal(festivalOf(at(2027, 9, 15)), 'lanterns');
  assert.equal(festivalOf(at(2027, 9, 15, 15)), undefined);
  assert.equal(festivalOf(at(2027, 9, 16)), undefined);
});

test('the little fir stands by the sea in the days round Christmas', () => {
  for (const day of [20, 23, 25, 26]) assert.ok(hasTree(at(2026, 12, day, 10)), `${day}`);
  for (const [month, day] of [
    [12, 19],
    [12, 27],
    [1, 25],
    [6, 24],
  ])
    assert.ok(!hasTree(at(2026, month, day)), `${month}-${day}`);
});

test('shooting stars have their nights', () => {
  const nameOf = (date) => showers[showerOf(date)?.shower]?.name;
  assert.equal(nameOf(at(2026, 12, 23)), 'Ursids');
  assert.equal(nameOf(at(2026, 12, 13)), 'Geminids');
  assert.equal(nameOf(at(2027, 8, 12)), 'Perseids');
  assert.equal(nameOf(at(2027, 6, 20)), undefined);
  // A night goes on past midnight, and past the end of a year.
  assert.equal(showerOf(at(2026, 12, 14, 3)).strength, 1);
  assert.equal(showerOf(at(2026, 12, 14, 22)).strength, 1 - 1 / 5);
  assert.equal(nameOf(at(2027, 1, 1)), 'Quadrantids');
  assert.equal(showerOf(at(2027, 1, 4, 5)).strength, 1);
  // No two of them claim a night, and there is a line for the best night of each.
  for (let day = 0; day < 365; day++) {
    const date = at(2027, 1, 1 + day);
    const near = showers.filter(({ night, days }) => {
      const [month, on] = night.split('-').map(Number);
      return Math.abs(at(2027, month, on) - date) <= days * 86_400_000 + 7_200_000;
    });
    assert.ok(near.length < 2, `${near.map(({ name }) => name)} on ${date.toDateString()}`);
  }
  for (const { name, night } of showers) {
    const [month, on] = night.split('-').map(Number);
    const { label, line } = skyMood(at(2027, month, on, 23));
    if (label === "TONIGHT'S SKY") assert.ok(line.startsWith(name), line);
    assert.ok(line.length <= 32, line);
  }
  assert.equal(skyMood(at(2027, 8, 12, 23)).line, 'Perseids tonight. Look up!');
  assert.notEqual(skyMood(at(2027, 8, 12, 9)).label, "TONIGHT'S SKY");
});

test('a shooting star flies straight away from where its shower comes from', () => {
  const luck = chances(7);
  for (let shower = 0; shower < showers.length; shower++) {
    const radiant = radiantOf(shower);
    assert.ok(Math.abs(Math.hypot(...radiant) - 1) < 1e-9);
    for (let i = 0; i < 40; i++) {
      const { at: place, lasts, bright } = meteorFrom(radiant, luck);
      const away = [0, 0.3, 0.6, 1].map((part) => Math.acos(dot(radiant, place(part))));
      assert.ok(away.every((far, j) => !j || far > away[j - 1]));
      // On one great circle: its middle is half way between its ends.
      const [a, b, c] = [0, 0.5, 1].map(place);
      const middle = a.map((part, axis) => part + c[axis]);
      const length = Math.hypot(...middle);
      assert.ok(Math.hypot(...b.map((part, axis) => part - middle[axis] / length)) < 1e-9);
      assert.ok(lasts > 0.3 && lasts < 1.1 && bright >= 0 && bright <= 1);
    }
  }
});

test('a stone skips over the water until it sinks', () => {
  const luck = chances(3);
  let most = 0;
  for (let i = 0; i < 400; i++) {
    const [across, down] = [luck(), 0.1 + luck() * 0.9];
    const touches = skipsFrom(across, down, luck);
    // First it touches where it was thrown,
    assert.ok(Math.abs(touches[0].across - across) < 1e-9);
    assert.ok(Math.abs(1 / touches[0].far - down) < 1e-9);
    assert.ok(touches.length >= 2 && touches.length <= 12);
    most = Math.max(most, touches.length);
    for (let j = 1; j < touches.length; j++) {
      // and then ever farther out, sooner and sooner.
      assert.ok(touches[j].far > touches[j - 1].far);
      if (j > 1)
        assert.ok(
          touches[j].at - touches[j - 1].at < touches[j - 1].at - touches[j - 2].at,
          'each hop is quicker than the one before',
        );
    }
  }
  assert.ok(most >= 8, `${most} at most`);
});
