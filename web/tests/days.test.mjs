import test from 'node:test';
import assert from 'node:assert/strict';
import { daysOfNote, fullMoon, shootingStars } from '../src/config/days.ts';
import { showers } from '../src/config/showers.ts';
import { lineOfDay, wordOfDay } from '../src/home/wordOfDay.ts';

// A zone with daylight saving time. Dates below are local times in this zone.
process.env.TZ = 'America/New_York';

test('days of note have their own line, by the local calendar', () => {
  for (const [date, zone, words] of [
    [[2027, 0, 1], 'Europe/London', /New Year/],
    [[2026, 11, 25], 'Europe/London', /Christmas/],
    // By the moon over Beijing, four minutes before midnight there.
    [[2027, 1, 6], 'Asia/Shanghai', /Lunar New Year/],
    [[2027, 1, 7], 'Asia/Shanghai', undefined],
    [[2027, 8, 15], 'Asia/Shanghai', /Mid-Autumn/],
    // The sun turned at 04:50 in Beijing, when it was still the day before in New York.
    [[2026, 11, 22], 'Asia/Shanghai', /longest night/],
    [[2026, 11, 21], 'America/New_York', /longest night/],
    [[2026, 11, 22], 'America/New_York', undefined],
    // In the south it is the other way round.
    [[2026, 11, 22], 'Australia/Sydney', /longest day/],
    [[2027, 5, 21], 'Europe/London', /longest day/],
    [[2027, 2, 20], 'Europe/London', /even/],
    [[2026, 9, 14], 'Europe/London', undefined],
  ]) {
    process.env.TZ = zone;
    for (const hour of [0, 12, 23]) {
      const line = lineOfDay(new Date(...date, hour), zone);
      if (words) assert.match(line ?? '', words, `${date} in ${zone}`);
      else assert.equal(line, undefined, `${date} in ${zone}`);
    }
  }
  process.env.TZ = 'America/New_York';
});

test('a full moon is told of in the evening and at night, for a night or two each month', () => {
  let nights = 0;
  for (let day = 1; day <= 365; day++) {
    const [noon, night] = [new Date(2027, 0, day, 12), new Date(2027, 0, day, 22)];
    assert.notEqual(wordOfDay(noon), fullMoon);
    if (wordOfDay(night) === fullMoon) nights++;
  }
  assert.ok(nights >= 12 && nights <= 26, `${nights} nights`);
  assert.equal(wordOfDay(new Date(2027, 0, 22, 21)), fullMoon);
});

test('most days pass without a word, and clouds send nobody to look for stars', () => {
  assert.equal(wordOfDay(new Date(2026, 9, 14, 12)), undefined);
  assert.equal(wordOfDay(new Date(2026, 9, 14, 22)), undefined);
  // A full moon, the night of the Perseids, and a holiday, which is one in any weather.
  const [moon, stars, holiday] = [
    new Date(2027, 0, 22, 21),
    new Date(2027, 7, 12, 22),
    new Date(2026, 11, 24, 22),
  ];
  assert.equal(wordOfDay(moon, true), undefined);
  assert.equal(wordOfDay(stars), 'Perseids tonight. Look up!');
  assert.equal(wordOfDay(stars, true), undefined);
  assert.equal(wordOfDay(holiday, true), wordOfDay(holiday));
});

test('the words fit the line under the greeting', () => {
  const { lines, sun } = daysOfNote;
  const names = showers.map(({ name }) => shootingStars.replace('…', name));
  for (const line of [...Object.keys(lines), ...Object.values(sun), fullMoon, ...names])
    assert.ok(line === line.trim() && line.length > 0 && line.length <= 32, line);
});
