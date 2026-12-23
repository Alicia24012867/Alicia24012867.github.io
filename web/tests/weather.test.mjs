import assert from 'node:assert/strict';
import test from 'node:test';
import { lasts, seasons, weathers } from '../src/config/weather.ts';
import { chances, drawWeather, isWeather, stays, suits } from '../src/sky/forecast.ts';

const names = Object.keys(weathers);
const day = { season: 'summer', dark: false, festive: false };
const night = { ...day, dark: true };
/** The same chances every time. */
const from = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('every weather can be drawn in some season, and fits the card on the homepage', () => {
  const drawn = new Set(Object.values(seasons).flatMap((library) => Object.keys(library)));
  assert.deepEqual([...drawn].sort(), names.toSorted());
  for (const [id, { name, line, degree, ...weather }] of Object.entries(weathers)) {
    assert.ok(name.length <= 18, `${id}: its name is too long`);
    assert.ok(line.length <= 34, `${id}: its line is too long`);
    for (const part of ['clouds', 'rain', 'snow', 'fog'])
      assert.ok((weather[part] ?? 0) >= 0 && (weather[part] ?? 0) <= 1, `${id}: ${part}`);
    // Nobody stands in the rain without the umbrella.
    if (weather.rain) assert.ok(weather.umbrella, id);
  }
});

test('rain, snow, wind, fog and clouds come in three degrees, each more than the one before', () => {
  const steps = {
    rain: ['lightRain', 'rain', 'heavyRain'],
    snow: ['lightSnow', 'snow', 'heavySnow'],
    wind: ['breeze', 'windy', 'strongWind'],
    fog: ['mist', 'fog', 'denseFog'],
    clouds: ['fewClouds', 'cloudy', 'overcast'],
  };
  for (const [part, ids] of Object.entries(steps)) {
    assert.deepEqual(
      ids.map((id) => weathers[id].degree),
      [1, 2, 3],
    );
    const [light, moderate, heavy] = ids.map((id) => weathers[id][part]);
    assert.ok(light < moderate && moderate < heavy, part);
  }
});

test('each season draws from its own library, by day and by night', () => {
  const random = from(7);
  for (const season of Object.keys(seasons))
    for (const dark of [false, true]) {
      const moment = { season, dark, festive: false };
      const seen = new Set();
      let last;
      for (let i = 0; i < 3000; i++) {
        const next = drawWeather(moment, last, random);
        assert.notEqual(next, last, 'the same weather twice');
        seen.add((last = next));
      }
      const fits = Object.keys(seasons[season]).filter((name) => suits(name, moment));
      assert.deepEqual([...seen].sort(), fits.sort(), `${season}, ${dark ? 'night' : 'day'}`);
    }
  assert.ok(!seasons.summer.snow && !seasons.winter.thunderstorm && !seasons.autumn.petalRain);
});

test('what needs the light or the dark waits for it, and festive nights are clear', () => {
  assert.ok(suits('rainbow', day) && !suits('rainbow', night));
  assert.ok(suits('fireflies', night) && !suits('fireflies', day));
  const festive = { season: 'winter', dark: true, festive: true };
  assert.deepEqual(
    chances(festive).map(([name]) => name),
    ['clear', 'fewClouds', 'windy', 'lightSnow', 'aurora'],
  );
});

test('one weather leads to another', () => {
  const often = (moment, last, name) => Object.fromEntries(chances(moment, last))[name];
  // Rainbows come after rain, and a rain grows or eases by a degree at a time.
  assert.ok(often(day, 'rain', 'rainbow') > 5 * often(day, 'clear', 'rainbow'));
  assert.equal(often(day, 'rain', 'heavyRain'), 2 * often(day, 'clear', 'heavyRain'));
  assert.equal(often(day, 'heavyRain', 'lightRain'), often(day, 'clear', 'lightRain'));
});

test('each stays for a while of its own', () => {
  assert.equal(
    stays(() => 0),
    lasts.least * 60_000,
  );
  assert.equal(
    stays(() => 1),
    lasts.most * 60_000,
  );
  assert.notEqual(stays(from(3)), stays(from(4)));
  assert.ok(isWeather('snow') && !isWeather('frogs') && !isWeather('toString') && !isWeather(null));
});
