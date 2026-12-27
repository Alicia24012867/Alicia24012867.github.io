import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clockText,
  hoursOf,
  lightAt,
  litMoon,
  moonName,
  moonPhase,
  skyAt,
  skyPeriod,
  sunAngle,
} from '../src/sky/hours.ts';
import { moduleOn } from './site.mjs';
import { seasonOf } from '../src/sky/seasons.ts';

const minutes = Array.from({ length: 1440 }, (_, minute) => minute / 60);

test('the light goes round the day without a jump, over midnight too', () => {
  let last = lightAt(minutes.at(-1));
  for (const hours of minutes) {
    const light = lightAt(hours);
    for (const [name, value] of Object.entries(light)) {
      assert.ok(value >= 0 && value <= 1, `${name} at ${hours}: ${value}`);
      assert.ok(Math.abs(value - last[name]) < 0.025, `${name} jumps at ${hours}`);
    }
    last = light;
  }
});

test('the light agrees with the mood card about the time of day', () => {
  for (const hours of minutes) {
    const { dawn, gold, dusk, night } = lightAt(hours);
    const period = skyPeriod(new Date(2026, 9, 14, 0, Math.round(hours * 60)));
    // Its evening is golden, then dusky, and its night dark from the last light to the first.
    if (period === 'evening') assert.ok(gold + dusk + night > 0.8, `evening at ${hours}`);
    if (period === 'evening') assert.ok(night < 0.72 && dawn === 0, `evening at ${hours}`);
    if (period === 'night') assert.ok(night + dusk + dawn > 0.8, `night at ${hours}`);
    if (period === 'night') assert.equal(gold, 0, `night at ${hours}`);
    if (hours >= 8 && hours <= 15.8) assert.equal(dawn + gold + dusk + night, 0, `day at ${hours}`);
  }
  assert.deepEqual(lightAt(0), { dawn: 0, gold: 0, dusk: 0, night: 1 });
  assert.equal(lightAt(5.8).dawn, 1);
  assert.equal(lightAt(17.5).gold, 1);
  assert.equal(lightAt(19).dusk, 1);
});

test('the sun is up by day and the moon by night, each highest half way', () => {
  const up = (hours) => {
    const { sunHeight, moonHeight } = skyAt(hours);
    return [sunHeight > 0.1, moonHeight > 0.1];
  };
  assert.deepEqual(up(8), [true, false]);
  assert.deepEqual(up(12), [true, false]);
  assert.deepEqual(up(16), [true, false]);
  assert.deepEqual(up(20), [false, true]);
  assert.deepEqual(up(0), [false, true]);
  assert.deepEqual(up(4), [false, true]);
  assert.ok(skyAt(12.1).sunHeight > 0.99);
  assert.ok(skyAt(0.1).moonHeight > 0.99);
  // From one side to the other, and never back while it can be seen.
  for (const body of ['sun', 'moon']) {
    let last = Infinity;
    for (const hours of minutes) {
      const { [`${body}Way`]: way, [`${body}Height`]: height } = skyAt(hours);
      if (last < 1 && way < last) assert.fail(`${body} turns back at ${hours}`);
      last = way;
      assert.equal(height > 0, way > 0 && way < 1, `${body} at ${hours}`);
    }
  }
});

test('the moon is new at eclipses of the sun and full at its own', () => {
  // Eclipses, at the middle of each, in universal time.
  for (const [time, phase] of [
    ['1999-08-11T11:03Z', 0],
    ['2017-08-21T18:26Z', 0],
    ['2024-04-08T18:17Z', 0],
    ['2026-08-12T17:46Z', 0],
    ['2027-08-02T10:07Z', 0],
    ['2018-07-27T20:22Z', 0.5],
    ['2025-09-07T18:12Z', 0.5],
    ['2026-03-03T11:34Z', 0.5],
  ]) {
    const off = Math.abs(((moonPhase(new Date(time)) - phase + 1.5) % 1) - 0.5);
    // A round from one new moon to the next takes some 709 hours.
    assert.ok(off * 709 < 3, `${time}: ${(off * 709).toFixed(1)} hours off`);
  }
  // It grows from new to full, in a little under fifteen days.
  assert.ok(moonPhase(new Date('2026-08-20T00:00Z')) > 0.2);
  assert.ok(moonPhase(new Date('2026-08-20T00:00Z')) < 0.3);
  assert.ok(moonPhase(new Date('2026-09-04T12:00Z')) > 0.7);
  assert.ok(moonPhase(new Date('2026-09-04T12:00Z')) < 0.8);
});

test('the moon is called by its name', () => {
  for (const [day, name] of [
    ['2026-12-09T00:52Z', 'New moon'],
    ['2026-12-13T12:00Z', 'Waxing crescent'],
    ['2026-12-17T05:43Z', 'First quarter'],
    ['2026-12-21T12:00Z', 'Waxing gibbous'],
    ['2026-12-24T01:28Z', 'Full moon'],
    ['2026-12-27T12:00Z', 'Waning gibbous'],
    ['2026-12-30T18:59Z', 'Last quarter'],
    ['2027-01-04T12:00Z', 'Waning crescent'],
    ['2027-01-07T20:24Z', 'New moon'],
  ])
    assert.equal(moonName(moonPhase(new Date(day))), name, day);
  // At every moment of a round it has one, and they follow one another.
  const round = Array.from({ length: 2000 }, (_, step) => moonName(step / 2000));
  const names = round.filter((name, step) => name !== round[step - 1]);
  assert.equal(names.length, 9);
  assert.equal(names[0], names[8]);
});

test('the lit part of the moon has the size its phase says, on the right side', () => {
  // Follows the path in small steps and adds up the area, and where its middle lies.
  const measure = (phase) => {
    const [, limb, bend, back] = litMoon(phase, 10).match(
      /^M0 -10A10 10 0 0 ([01]) 0 10A([\d.]+) 10 0 0 ([01]) 0 -10Z$/,
    );
    const half = (radius, clockwise, from) =>
      Array.from({ length: 400 }, (_, step) => {
        const turn = ((step + 0.5) / 400) * Math.PI;
        const side = clockwise === (from === 'top') ? 1 : -1;
        return side * radius * Math.sin(turn);
      });
    const outer = half(10, limb === '1', 'top');
    const inner = half(+bend, back === '1', 'bottom');
    let area = 0;
    let lean = 0;
    outer.forEach((x, step) => {
      const slice = Math.sin(((step + 0.5) / 400) * Math.PI) * (Math.PI / 400) * 10;
      area += Math.abs(x - inner[step]) * slice;
      lean += (x + inner[step]) * slice;
    });
    return { part: area / (Math.PI * 100), side: Math.sign(Math.round(lean)) };
  };
  for (const [phase, side] of [
    [0.05, 1],
    [0.15, 1],
    [0.25, 1],
    [0.4, 1],
    [0.6, -1],
    [0.75, -1],
    [0.9, -1],
  ]) {
    const lit = measure(phase);
    const wanted = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    assert.ok(Math.abs(lit.part - wanted) < 0.01, `${phase}: ${lit.part} for ${wanted}`);
    assert.equal(lit.side, side, `the lit side at ${phase}`);
  }
  assert.ok(measure(0.001).part < 0.01);
  assert.ok(measure(0.4999).part > 0.99);
});

test('the clock shows the visitor’s own way of telling the time', () => {
  for (const [hours, long, short] of [
    [0, '00:00', '12:00 AM'],
    [0.5, '00:30', '12:30 AM'],
    [9 + 5 / 60, '09:05', '9:05 AM'],
    [12, '12:00', '12:00 PM'],
    [14 + 32 / 60, '14:32', '2:32 PM'],
    [23 + 59 / 60, '23:59', '11:59 PM'],
  ]) {
    assert.deepEqual(clockText(hours, false), { time: long });
    const { time, half } = clockText(hours, true);
    assert.equal(`${time} ${half}`, short);
  }
  // Every minute comes back as itself, whatever rounding its fraction has been through.
  for (let minute = 0; minute < 1440; minute++) {
    const date = new Date(2026, 9, 14, 0, minute);
    const shown = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    assert.equal(clockText(hoursOf(date), false).time, shown);
  }
});

test('the sun comes round to each quarter of its year when it does', () => {
  for (const [moment, degrees] of [
    ['2026-03-20T14:46Z', 0],
    ['2026-06-21T08:25Z', 90],
    ['2026-09-23T00:05Z', 180],
    ['2026-12-21T20:50Z', 270],
    ['2030-12-21T20:09Z', 270],
  ]) {
    const away = ((sunAngle(new Date(moment)) - degrees + 540) % 360) - 180;
    // A degree is about a day.
    assert.ok(Math.abs(away) < 0.02, `${moment} is off by ${away}`);
  }
});

test('seasons go by the date and by the half of the earth the visitor is on', () => {
  const year = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer'].concat([
    'summer',
    'summer',
    'autumn',
    'autumn',
    'autumn',
    'winter',
  ]);
  const months = (zone) => year.map((_, month) => seasonOf(new Date(2026, month, 15), zone));
  for (const zone of ['Asia/Shanghai', 'Europe/London', 'America/New_York', 'Pacific/Honolulu', ''])
    assert.deepEqual(months(zone), year, zone);
  for (const zone of [
    'Australia/Sydney',
    'Pacific/Auckland',
    'America/Sao_Paulo',
    'America/Argentina/Buenos_Aires',
    'America/Buenos_Aires',
    'Africa/Johannesburg',
  ])
    assert.deepEqual(months(zone), [...year.slice(6), ...year.slice(0, 6)], zone);
});

test('leaving the sky ends the passing day and the minute timer', async (t) => {
  const timers = new Set();
  const frames = new Set();
  const root = { dataset: {} };
  const globals = {
    document: Object.assign(new EventTarget(), {
      documentElement: root,
      querySelectorAll: () => [],
    }),
    window: Object.assign(new EventTarget(), {
      matchMedia: () => ({ matches: false }),
      setTimeout: (fn) => {
        timers.add(fn);
        return fn;
      },
      clearTimeout: (id) => timers.delete(id),
    }),
    requestAnimationFrame: (fn) => {
      frames.add(fn);
      return fn;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
    globalThis[key] = value;
  }
  const { follow, passDay, lookFrom } = await moduleOn(t, 'home', '/src/sky/clock.ts');
  const stop = follow(() => {});
  passDay();
  assert.equal(timers.size, 1);
  assert.equal(frames.size, 1);
  stop();
  assert.equal(frames.size, 0);
  assert.equal(root.dataset.dayPasses, undefined);
  lookFrom();
  assert.equal(timers.size, 0);
});

test('the air loop pauses while the tab is hidden and stops once every layer rests', async (t) => {
  const frames = new Set();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const win = new EventTarget();
  const globals = {
    document: doc,
    window: win,
    requestAnimationFrame: (fn) => {
      frames.add(fn);
      return fn;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
    globalThis[key] = value;
  }
  const { wake, rest } = await moduleOn(t, 'home', '/src/sky/air.ts');
  const layer = () => true;
  wake(layer);
  assert.equal(frames.size, 1);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(frames.size, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(frames.size, 1);
  rest(layer);
  assert.equal(frames.size, 0);
});

test('aurora reuses its pixel buffer and matches the reference curtain', async (t) => {
  let imageDataCalls = 0;
  let lastSheet;
  const silk = {
    canvas: {},
    createImageData: (w, h) => {
      imageDataCalls++;
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData(sheet) {
      lastSheet = sheet;
    },
  };
  const beforeDoc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => {
    if (beforeDoc) Object.defineProperty(globalThis, 'document', beforeDoc);
    else delete globalThis.document;
  });
  Object.defineProperty(globalThis, 'document', {
    value: { createElement: () => ({ width: 0, height: 0, getContext: () => silk }) },
    configurable: true,
    writable: true,
  });

  const { sights } = await moduleOn(t, 'home', '/src/sky/sights.ts');
  const sight = sights();
  const paint = { setTransform() {}, drawImage() {}, globalAlpha: 1 };
  const air = { paint, scale: 2, width: 1440, height: 680, wind: 20, night: true };
  const spell = {
    id: 'aurora',
    kind: 'clear',
    name: 'Aurora',
    line: '',
    sight: 'aurora',
    lay: { at: 0, depth: 0 },
    until: Infinity,
  };

  sight.draw(air, spell, 3, 1.5);
  sight.draw(air, spell, 0.016, 4.25);
  assert.equal(imageDataCalls, 1, 'ImageData is allocated once and reused across frames');

  // Compare against the exact reference formula at time = 4.25.
  const [across, down, time] = [128, 40, 4.25];
  const expected = new Uint8ClampedArray(across * down * 4);
  for (let i = 0; i < across; i++) {
    const u = i / across;
    for (const [k, pace, lift] of [
      [0, 0.11, 0.62],
      [1, -0.08, 0.86],
    ]) {
      const bend = u * 5.2 + k * 2.1 + 0.7 * Math.sin(u * 7 + time * pace * 1.7);
      const foot =
        lift + 0.13 * Math.sin(bend + time * pace) + 0.05 * Math.sin(bend * 2.3 - time * 0.16);
      const folds =
        0.55 + 0.45 * Math.sin(u * 46 + 5 * Math.sin(u * 6 + time * 0.13) + time * 0.21 * (k + 1));
      const reach = 0.5 + 0.2 * Math.sin(u * 9 - time * 0.09 + k);
      const fade = Math.min(1, u / 0.12, (1 - u) / 0.12) * (0.55 + 0.45 * Math.sin(bend * 0.8 + 1));
      for (let j = 0; j < down; j++) {
        const over = foot - j / down;
        const bright =
          over < 0 ? Math.exp(-((over / 0.035) ** 2)) : Math.exp(-over / (reach * 0.42));
        const alpha = bright * folds * fade * Math.min(1, (down - 1 - j) / 7);
        const at = (j * across + i) * 4;
        const before = expected[at + 3] / 255;
        const high = Math.min(1, Math.max(0, over / 0.42));
        const both = before + alpha;
        if (both < 0.004) continue;
        [96 + 88 * high, 240 - 118 * high, 190 + 62 * high].forEach((colour, c) => {
          expected[at + c] = (expected[at + c] * before + colour * alpha) / both;
        });
        expected[at + 3] = Math.min(1, both) * 255;
      }
    }
  }
  let maxDiff = 0;
  for (let i = 0; i < expected.length; i++) {
    maxDiff = Math.max(maxDiff, Math.abs(lastSheet.data[i] - expected[i]));
  }
  assert.ok(maxDiff <= 1, `max channel diff was ${maxDiff}`);
});
