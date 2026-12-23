import { boom } from '../sound/sounds';
import type { Feast, FestiveSky } from './festive';

const chance = (from: number, to: number) => from + Math.random() * (to - from);
const pick = <Item>(items: Item[]) => items[Math.floor(Math.random() * items.length)]!;
const whole = 2 * Math.PI;

// By night the fireworks are light, and by day they are ink: the petals, and their paler middle.
const hues = {
  night: [
    ['#ff9fc4', '#ffdbe8'],
    ['#9dbdff', '#dfe9ff'],
    ['#ffcf7a', '#fff0c8'],
    ['#c7a8ff', '#ebe0ff'],
  ],
  day: [
    ['#e0517c', '#ee86a8'],
    ['#e2952a', '#efb95e'],
    ['#7d53cf', '#a586e6'],
  ],
};
const gold = { night: '#ffe2a0', day: '#e59d2c' };

/** Sparks of one colour that fly together. */
interface Ring {
  hue: string;
  wide: number;
  lasts: number;
  /** Seconds of its way that each spark still shows behind it. */
  trail: number;
  /** How far it sinks in its first second, in parts of the firework's size. */
  sinks: number;
  /** Where each flies, and how it glitters. */
  sparks: { cos: number; sin: number; quick: number; turn: number }[];
}
const ringOf = (
  hue: string,
  [wide, lasts, trail, sinks]: [number, number, number, number],
  sparks: [way: number, far: number][],
): Ring => ({
  hue,
  wide,
  lasts,
  trail,
  sinks,
  sparks: sparks.map(([way, far]) => ({
    cos: Math.cos(way) * far,
    sin: Math.sin(way) * far,
    quick: chance(16, 34),
    turn: chance(0, whole),
  })),
});
const around = (count: number, far: (way: number) => number, turn = chance(0, whole)) =>
  Array.from({ length: count }, (_, i): [number, number] => {
    const way = (i / count) * whole;
    return [way + turn, far(way)];
  });

/** How far the edge of a blossom is from its heart: five petals, each with a notch. */
const edge = (way: number) => {
  const petal = Math.abs(Math.cos(2.5 * way));
  return 0.4 + 0.6 * petal ** 0.62 - Math.max(0, petal - 0.95) * 2.6;
};
/** Opens as a blossom, with gold at its heart. */
function blossom(night: boolean, turn: number): Ring[] {
  const [outer, inner] = pick(hues[night ? 'night' : 'day']);
  return [
    ringOf(
      inner!,
      [1.2, 1.8, 0.07, 0.075],
      around(44, (way) => edge(way) * chance(0.3, 0.6), turn),
    ),
    ringOf(
      inner!,
      [1.3, 2.1, 0.08, 0.075],
      around(64, (way) => edge(way) * chance(0.7, 0.8), turn),
    ),
    ringOf(
      outer!,
      [1.9, 2.5, 0.09, 0.075],
      around(90, (way) => edge(way) * chance(0.98, 1.01), turn),
    ),
    ringOf(
      gold[night ? 'night' : 'day'],
      [1.6, 2.6, 0.05, 0.075],
      around(14, () => chance(0.11, 0.22)),
    ),
  ];
}
/** Hangs down in long threads of gold, like a willow. */
const willow = (night: boolean) => [
  ringOf(
    gold[night ? 'night' : 'day'],
    [1.3, 3.8, 0.24, 0.2],
    around(72, () => chance(0.5, 1)),
  ),
];

interface Firework {
  x: number;
  y: number;
  size: number;
  began: number;
  /** How far beside it the spark sets out that climbs to it, and how long it climbs. */
  lean: number;
  rises: number;
  heard: boolean;
  rings: Ring[];
  /** How far a blossom is turned. */
  turn?: number;
}

/** A soft round light of a colour, painted once. */
const lights = new Map<string, HTMLCanvasElement>();
function lightOf(hue: string, night: boolean) {
  let light = lights.get(hue);
  if (light) return light;
  light = document.createElement('canvas');
  light.width = light.height = 64;
  const paint = light.getContext('2d')!;
  const glow = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, night ? '#ffffff' : hue);
  glow.addColorStop(0.14, hue + (night ? 'e6' : 'b3'));
  glow.addColorStop(0.36, hue + '3d');
  glow.addColorStop(1, hue + '00');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, 64, 64);
  lights.set(hue, light);
  return light;
}

/** The petals of a blossom, glowing in the smoke between its sparks, painted once. */
const petals = new Map<string, HTMLCanvasElement>();
function petalsOf(hue: string) {
  let sheet = petals.get(hue);
  if (sheet) return sheet;
  sheet = document.createElement('canvas');
  sheet.width = sheet.height = 256;
  const paint = sheet.getContext('2d')!;
  // Only the shadow of the shape falls on the sheet, which has soft edges in every browser.
  paint.shadowColor = hue;
  paint.shadowBlur = 16;
  paint.shadowOffsetX = 256;
  paint.beginPath();
  for (const [way, far] of around(120, edge, 0))
    paint.lineTo(-128 + Math.cos(way) * far * 104, 128 + Math.sin(way) * far * 104);
  paint.fill();
  // Fainter towards the heart.
  paint.shadowColor = 'transparent';
  paint.globalCompositeOperation = 'destination-in';
  const fades = paint.createRadialGradient(128, 128, 0, 128, 128, 120);
  fades.addColorStop(0, '#0000001a');
  fades.addColorStop(0.45, '#00000059');
  fades.addColorStop(1, '#000000d9');
  paint.fillStyle = fades;
  paint.fillRect(0, 0, 256, 256);
  petals.set(hue, sheet);
  return sheet;
}

export function fireworks(sky: FestiveSky): Feast {
  let sent: Firework[] = [];
  let time = 0;
  let next = 0.4;

  const sendTo = (x: number, y: number, size: number) => {
    const turn = Math.random() < 0.8 ? chance(0, whole) : undefined;
    const rings = turn === undefined ? willow(sky.night) : blossom(sky.night, turn);
    const [rises, lean] = [chance(0.95, 1.3), chance(-30, 30)];
    sent.push({ x, y, size, rings, turn, rises, lean, began: time, heard: false });
  };
  const sizeOf = () =>
    sky.overSea
      ? chance(0.26, 0.4) * sky.horizon
      : sky.small
        ? chance(0.15, 0.21) * sky.width
        : chance(0.095, 0.145) * sky.height;
  const sendOne = () => {
    const { overSea, small, width, height, horizon } = sky;
    const size = sizeOf();
    if (overSea) {
      // On a wide sea, to either side of the words.
      const across = small
        ? chance(0.12, 0.88)
        : Math.random() < 0.5
          ? chance(0.1, 0.3)
          : chance(0.68, 0.84);
      sendTo(across * width, chance(0.34, 0.62) * horizon, size);
    } else if (small) sendTo(chance(0.12, 0.6) * width, chance(0.12, 0.24) * height, size);
    // Before her eyes.
    else sendTo(chance(0.4, 0.56) * width, chance(0.15, 0.36) * height, size);
  };

  const climbs = ({ x, y, lean, rises }: Firework, age: number) => {
    const { paint, night, overSea, horizon, height } = sky;
    const from = overSea ? horizon : y + height * 0.34;
    const light = lightOf(gold[night ? 'night' : 'day'], night);
    for (let i = 0; i < 12; i++) {
      const part = age / rises - i * 0.02;
      if (part < 0) return;
      // Slower and slower, and a little to one side and the other.
      const up = 1 - (1 - part) ** 2;
      const wide = 9 - i * 0.55;
      paint.globalAlpha = (1 - i / 12) * 0.9 * Math.min(1, part * 5);
      const left = x + lean * (1 - up) + Math.sin(part * 26) * 0.8;
      paint.drawImage(light, left - wide / 2, from + (y - from) * up - wide / 2, wide, wide);
    }
  };
  const opens = ({ x, y, size, rings, turn }: Firework, age: number) => {
    const { paint, night, overSea, horizon } = sky;
    let alive = false;
    if (age < 0.7) {
      const flash = lightOf(rings[rings.length > 1 ? 2 : 0]!.hue, night);
      const wide = size * 2.9;
      paint.globalAlpha = (1 - age / 0.7) ** 2 * (night ? 0.42 : 0.2);
      paint.drawImage(flash, x - wide / 2, y - wide / 2, wide, wide);
      // The water under it lights up too.
      if (overSea) paint.drawImage(flash, x - wide / 2, horizon - 2, wide, size * 0.9);
    }
    const spread = (since: number) => size * (1 - Math.exp(-2.5 * since));
    // The faster it falls the more the air holds it up.
    const sunk = (since: number, sinks: number) =>
      (size * sinks * since * since) / (1 + since * 0.7);
    if (turn !== undefined && age < 2) {
      const wide = (spread(age) / 104) * 256;
      paint.save();
      paint.translate(x, y + sunk(age, 0.075));
      paint.rotate(turn);
      paint.globalAlpha = (1 - age / 2) ** 1.3 * (night ? 0.62 : 0.8);
      paint.drawImage(petalsOf(rings[2]!.hue), -wide / 2, -wide / 2, wide, wide);
      paint.restore();
    }
    for (const { hue, wide, lasts, trail, sinks, sparks } of rings) {
      const part = age / lasts;
      if (part >= 1) continue;
      alive = true;
      const glows = part < 0.4 ? 1 : 1 - ((part - 0.4) / 0.6) ** 1.5;
      // Towards the end its sparks glitter.
      const dark = part < 0.45 ? -2 : (part - 0.45) * 2.4 - 1;
      const at = (back: number) => {
        const since = Math.max(0, age - back * trail);
        return [spread(since), y + sunk(since, sinks)] as const;
      };
      const [far, down] = at(0);
      const lit = sparks.filter(
        ({ sin, quick, turn }) =>
          Math.sin(age * quick + turn) > dark && down + sin * far < horizon - 2,
      );
      paint.strokeStyle = hue;
      for (let back = 3; back; back--) {
        const [from, fromY] = at(back);
        const [to, toY] = at(back - 1);
        paint.globalAlpha = glows * [0.8, 0.4, 0.16][back - 1]!;
        paint.lineWidth = wide * (1.1 - back * 0.2);
        paint.beginPath();
        for (const { cos, sin } of lit) {
          paint.moveTo(x + cos * from, fromY + sin * from);
          paint.lineTo(x + cos * to, toY + sin * to);
        }
        paint.stroke();
      }
      const light = lightOf(hue, night);
      const broad = wide * (night ? 6.4 : 3.8);
      paint.globalAlpha = glows;
      for (const { cos, sin } of lit)
        paint.drawImage(
          light,
          x + cos * far - broad / 2,
          down + sin * far - broad / 2,
          broad,
          broad,
        );
      if (!overSea) continue;
      // The sea has them again, broken up by the waves.
      paint.fillStyle = hue;
      paint.globalAlpha = glows * 0.34;
      paint.beginPath();
      for (const { cos, sin, quick, turn } of lit) {
        if (Math.sin(age * quick * 0.4 + turn) < 0.1) continue;
        const under = horizon + (horizon - down - sin * far) * 0.42;
        if (under > horizon) paint.rect(x + cos * far + Math.sin(under) * 5 - 4, under, 8, 1.3);
      }
      paint.fill();
    }
    return alive;
  };

  return {
    send: (x, y) => sendTo(x, y, sizeOf()),
    draw(dt) {
      time += dt;
      if (time > next) {
        sendOne();
        // Close together for the first ten minutes of the new year.
        const date = new Date();
        const first = date.getHours() === 0 && date.getMinutes() < 10;
        next = time + (first ? chance(0.4, 1) : Math.random() < 0.3 ? 0.45 : chance(1.6, 3.8));
      }
      sky.paint.lineCap = 'round';
      sent = sent.filter((firework) => {
        const age = time - firework.began;
        if (age < firework.rises) {
          climbs(firework, age);
          return true;
        }
        if (!firework.heard) {
          firework.heard = true;
          boom((firework.x / sky.width) * 1.4 - 0.7);
        }
        return opens(firework, age - firework.rises);
      });
    },
  };
}
