import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { skyAt, skyPeriod } from '../src/sky/hours.ts';

const source = fs.readFileSync(
  new URL('../sites/home/components/SkyPaint.astro', import.meta.url),
  'utf8',
);
const script = source.match(/<script is:inline>([\s\S]*?)<\/script>/)[1];

test('the first paint of the sky is the one that the clock goes on with', () => {
  const names = ['dawn', 'gold', 'dusk', 'night', 'sun', 'moon', 'dial-sun', 'dial-moon'];
  for (let minute = 0; minute < 1440; minute += 7) {
    const now = new Date(2026, 5, 21, 0, minute);
    const root = { dataset: {} };
    const elements = names.map((hour) => {
      const painted = {};
      const style = { setProperty: (name, value) => (painted[name] = value) };
      const toggleAttribute = (name, on) => (painted[name] = on);
      return { dataset: { hour }, style, toggleAttribute, painted };
    });
    new Function('Date', 'document', script)(
      function () {
        return now;
      },
      { documentElement: root, querySelectorAll: () => elements },
    );
    const sky = skyAt(now.getHours() + now.getMinutes() / 60);
    assert.equal(root.dataset.sky, skyPeriod(now));
    for (const { dataset, painted } of elements) {
      const [body] = dataset.hour.match(/sun|moon/) ?? [];
      const wanted = body
        ? {
            '--way': sky[body + 'Way'].toFixed(4),
            ...(dataset.hour === body && { '--height': sky[body + 'Height'].toFixed(4) }),
          }
        : { '--light': sky[dataset.hour].toFixed(4), 'data-unlit': !sky[dataset.hour] };
      assert.deepEqual(painted, wanted, `${dataset.hour} at ${now}`);
    }
  }
});
