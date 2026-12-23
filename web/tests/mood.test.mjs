import test from 'node:test';
import assert from 'node:assert/strict';
import { daysOfNote, fullMoon, moods, shootingStars } from '../src/config/moods.ts';
import { showers } from '../src/config/showers.ts';
import { lineOfDay, moodOf, skyMood } from '../src/home/skyMood.ts';
import { skyPeriod } from '../src/sky/hours.ts';

// A zone with daylight saving time. Dates below are local times in this zone.
process.env.TZ = 'America/New_York';

const lineIndex = (date) => moods[skyPeriod(date)].lines.indexOf(moodOf(date).line);

test('the mood follows the local hour: day from 6:00, evening from 17:00, night from 20:00', () => {
  for (const [hour, minute, period] of [
    [0, 0, 'night'],
    [5, 59, 'night'],
    [6, 0, 'day'],
    [16, 59, 'day'],
    [17, 0, 'evening'],
    [19, 59, 'evening'],
    [20, 0, 'night'],
    [23, 59, 'night'],
  ]) {
    const mood = skyMood(new Date(2026, 9, 14, hour, minute));
    assert.equal(mood.period, period, `${hour}:${minute}`);
    assert.equal(mood.label, moods[period].label);
    assert.ok(moods[period].lines.includes(mood.line));
  }
});

test('each part of the day changes its line daily', (t) => {
  t.after(() => (process.env.TZ = 'America/New_York'));
  // Consecutive days step through each list, including the daylight saving changes of
  // zones whose local midnight crosses a UTC date boundary when clocks change.
  for (const zone of ['America/New_York', 'Europe/London', 'Asia/Shanghai']) {
    process.env.TZ = zone;
    for (const [period, hour] of [
      ['day', 12],
      ['evening', 18],
      ['night', 22],
    ]) {
      const count = moods[period].lines.length;
      for (const [month, first] of [
        [2, 1],
        [9, 20],
      ]) {
        for (let day = first; day < first + 16; day++) {
          const today = lineIndex(new Date(2026, month, day, hour));
          const tomorrow = lineIndex(new Date(2026, month, day + 1, hour));
          assert.equal(tomorrow, (today + 1) % count, `${zone} ${period} ${month + 1}/${day}`);
        }
      }
    }
  }
});

test('a night keeps its line past midnight and changes it at 6:00', () => {
  for (const evening of [new Date(2026, 9, 14, 20), new Date(2026, 2, 7, 23)]) {
    const night = moodOf(evening);
    for (const hour of [0, 3, 5]) {
      const after = new Date(
        evening.getFullYear(),
        evening.getMonth(),
        evening.getDate() + 1,
        hour,
      );
      assert.equal(moodOf(after).line, night.line, after.toString());
    }
  }
  assert.notEqual(
    moodOf(new Date(2026, 9, 15, 5, 59)).line,
    moodOf(new Date(2026, 9, 15, 20)).line,
  );
});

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
    assert.notEqual(skyMood(noon).line, fullMoon.line);
    if (skyMood(night).line === fullMoon.line) nights++;
  }
  assert.ok(nights >= 12 && nights <= 26, `${nights} nights`);
  assert.equal(skyMood(new Date(2027, 0, 22, 21)).line, fullMoon.line);
});

test('under clouds the clock has other words, which do not send anyone to look for stars', () => {
  for (const [period, hour] of [
    ['day', 12],
    ['evening', 18],
    ['night', 22],
  ])
    for (let day = 1; day < 9; day++) {
      const { line } = moodOf(new Date(2026, 9, day, hour), true);
      assert.ok(moods[period].covered.includes(line), line);
    }
  // A full moon, the night of the Perseids, and a holiday, which is one in any weather.
  const [moon, stars, holiday] = [
    new Date(2027, 0, 22, 21),
    new Date(2027, 7, 12, 22),
    new Date(2026, 11, 24, 22),
  ];
  assert.equal(skyMood(moon, true).line, fullMoon.covered);
  assert.equal(skyMood(stars).line, 'Perseids tonight. Look up!');
  assert.equal(skyMood(stars, true).line, 'Perseids, if clouds allow.');
  assert.equal(skyMood(holiday, true).line, skyMood(holiday).line);
});

test('mood lines fit the card', () => {
  const fits = (line) =>
    assert.ok(line === line.trim() && line.length > 0 && line.length <= 32, line);
  for (const [period, { label, lines, covered }] of Object.entries(moods)) {
    assert.equal(label, label.toUpperCase(), period);
    for (const those of [lines, covered]) {
      assert.ok(those.length > 0, period);
      assert.equal(new Set(those).size, those.length, `${period} repeats a line`);
      those.forEach(fits);
    }
  }
  const { label, lines, sun } = daysOfNote;
  [...Object.keys(lines), ...Object.values(sun), fullMoon.line, fullMoon.covered].forEach(fits);
  for (const { name } of showers)
    for (const line of [shootingStars.line, shootingStars.covered]) fits(line.replace('…', name));
  for (const each of [label, fullMoon.label, shootingStars.label]) assert.ok(each.length <= 14);
  // A day that is written wrongly would never come.
  for (const [line, days] of Object.entries(lines))
    for (const day of days.split(' ')) {
      const [date, month, year = 2028] = day.split('-').map(Number).reverse();
      const real = new Date(year, month - 1, date);
      assert.ok(real.getMonth() === month - 1 && real.getDate() === date, `${line}: ${day}`);
    }
});
