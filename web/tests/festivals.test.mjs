import assert from 'node:assert/strict';
import test from 'node:test';
import { showers } from '../src/config/showers.ts';
import { wordOfDay } from '../src/home/wordOfDay.ts';
import { festivalOf } from '../src/sky/festivals.ts';
import { showerOf } from '../src/sky/showers.ts';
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
    const word = wordOfDay(at(2027, month, on, 23));
    if (word?.includes('Look up!') && !word.includes('moon'))
      assert.ok(word.startsWith(name), word);
    assert.ok(!word || word.length <= 32, word);
  }
  assert.equal(wordOfDay(at(2027, 8, 12, 23)), 'Perseids tonight. Look up!');
  assert.equal(wordOfDay(at(2027, 8, 12, 9)), undefined);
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
