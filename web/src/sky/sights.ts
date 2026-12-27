import { sparkleOf } from '../components/petals/paint';
import type { Air } from './falling';
import type { Spell } from './weather';

const circle = Math.PI * 2;
const { sin, cos, random, exp } = Math;

/** A light of its own size, drawn once: a firefly is only its glow. */
function glow(colour: string, heart: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const paint = canvas.getContext('2d')!;
  const light = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, heart);
  light.addColorStop(0.14, heart);
  light.addColorStop(0.2, `${colour}b0`);
  light.addColorStop(0.45, `${colour}38`);
  light.addColorStop(1, `${colour}00`);
  paint.fillStyle = light;
  paint.fillRect(0, 0, 64, 64);
  return canvas;
}

type Point = [number, number];
/** The way of a flash: straight on, but never quite. */
function bolt([x1, y1]: Point, [x2, y2]: Point, bends: number): Point[] {
  if (bends < 5) return [[x2, y2]];
  const middle: Point = [(x1 + x2) / 2 + (random() - 0.5) * bends, (y1 + y2) / 2];
  return [...bolt([x1, y1], middle, bends / 2), ...bolt(middle, [x2, y2], bends / 2)];
}

const glitterDay = ['#5b9be0', '#e09ac0', '#6bb2ea'] as const;
const auroraBands = [
  [0, 0.11, 0.62],
  [1, -0.08, 0.86],
] as const;

/** What else there may be in a sky (config/weather.ts): it fades in, and out again. */
export function sights() {
  const shown = { lightning: 0, fireflies: 0, glitter: 0, aurora: 0 };
  let flash: { ways: Point[][]; x: number; age: number } | undefined;
  let wait = 2 + random() * 3;
  const flies = Array.from({ length: 26 }, () => Array.from({ length: 6 }, random));
  let light: HTMLCanvasElement | undefined;
  let silk: CanvasRenderingContext2D | undefined;
  let silkSheet: ImageData | undefined;

  const draws = {
    /** One flash in a long while, that lights up the clouds round it twice, softly. */
    lightning({ paint, width, height, night }: Air, strength: number, dt: number) {
      if ((wait -= dt) < 0) {
        wait = 7 + random() * 11;
        const x = width * (0.08 + random() * 0.84);
        const foot: Point = [x + (random() - 0.5) * width * 0.16, height * (0.5 + random() * 0.2)];
        const way: Point[] = [[x, -10], ...bolt([x, -10], foot, height * 0.22)];
        const fork = way[Math.floor(way.length * (0.3 + random() * 0.3))]!;
        const end: Point = [fork[0] + (random() - 0.5) * height * 0.34, fork[1] + height * 0.2];
        flash = { ways: [way, [fork, ...bolt(fork, end, height * 0.1)]], x, age: 0 };
      }
      if (!flash) return;
      flash.age += dt;
      const { age, ways, x } = flash;
      const bright =
        strength * Math.max(0, 1 - age / 0.16, 0.75 * (1 - Math.abs(age - 0.3) / 0.22));
      if (age > 0.6) flash = undefined;
      if (bright <= 0) return;
      const clouds = paint.createRadialGradient(x, 0, 0, x, 0, width * 0.42);
      clouds.addColorStop(0, night ? '#c9d2ff' : '#fff');
      clouds.addColorStop(1, night ? '#8c9bff00' : '#ffffff00');
      paint.globalAlpha = 0.42 * bright;
      paint.fillStyle = clouds;
      paint.fillRect(0, 0, width, height);
      paint.lineJoin = 'round';
      ways.forEach((way, fork) => {
        paint.beginPath();
        for (const [px, py] of way) paint.lineTo(px, py);
        for (const [wide, colour, alpha] of [
          [7, '#aab4ff', 0.2],
          [1.7, '#fff', 0.95],
        ] as const) {
          paint.lineWidth = fork ? wide * 0.6 : wide;
          paint.strokeStyle = colour;
          paint.globalAlpha = alpha * bright;
          paint.stroke();
        }
      });
    },
    fireflies({ paint, width, height, night }: Air, strength: number, _: number, time: number) {
      light ??= glow('#ffd86b', '#fffbe0');
      const many = Math.round(flies.length * Math.min(1, 0.4 + width / 2200));
      const scale = night ? 1 : 0.9;
      for (let i = 0; i < many; i++) {
        const fly = flies[i]!;
        const a = fly[0]!;
        const b = fly[1]!;
        const c = fly[2]!;
        const d = fly[3]!;
        const e = fly[4]!;
        const f = fly[5]!;
        // Each wanders about a place of its own, and shines in its own time.
        const x =
          width * a + 46 * sin(time * (0.2 + c * 0.25) + d * circle) + 18 * sin(time * 0.9 * e);
        const y = height * (0.42 + 0.52 * b) + 30 * cos(time * (0.23 + d * 0.2) + e * circle);
        const beat = Math.max(0, sin(time * (0.7 + f * 0.6) + a * circle)) ** 1.6;
        const size = (17 + 15 * c) * scale;
        paint.globalAlpha = strength * (0.06 + 0.94 * beat);
        paint.drawImage(light, x - size, y - size, size * 2, size * 2);
      }
    },
    /** Ice so fine that it only shows where it catches the light. */
    glitter({ paint, width, height, night }: Air, strength: number, _: number, time: number) {
      const limit = 70 * Math.min(1, 0.35 + width / 2200);
      const nightSprite = night ? sparkleOf('#eaf1ff') : undefined;
      for (let i = 0; i < limit; i++) {
        const a = (i * 0.618034) % 1;
        const b = (i * 0.754878) % 1;
        const c = (i * 0.56984) % 1;
        const beat = Math.max(0, sin(time * (0.9 + c) + i * 2.4)) ** 9;
        if (beat < 0.02) continue;
        const x = ((a * width + time * (5 + 9 * c)) % (width * 1.04)) - width * 0.02;
        const y = ((b * height + time * (7 + 10 * a)) % (height * 1.04)) - height * 0.02;
        const sprite = nightSprite ?? sparkleOf(glitterDay[i % 3]!);
        const span = (2 + 4.4 * c * beat) * (16 / 14);
        paint.globalAlpha = strength * beat;
        paint.drawImage(sprite, x - span, y - span, span * 2, span * 2);
      }
    },
    /** Curtains of light, painted small and hung up large: that alone makes them soft. */
    aurora({ paint, width, height, night }: Air, strength: number, _: number, time: number) {
      const across = 128;
      const down = 40;
      if (!silk) {
        silk = Object.assign(document.createElement('canvas'), {
          width: across,
          height: down,
        }).getContext('2d')!;
        silkSheet = silk.createImageData(across, down);
      }
      const data = silkSheet!.data;
      data.fill(0);
      for (let i = 1; i < across; i++) {
        const u = i / across;
        const edgeFade = Math.min(1, u / 0.12, (1 - u) / 0.12);
        for (let b = 0; b < auroraBands.length; b++) {
          const [k, pace, lift] = auroraBands[b]!;
          const bend = u * 5.2 + k * 2.1 + 0.7 * sin(u * 7 + time * pace * 1.7);
          const foot = lift + 0.13 * sin(bend + time * pace) + 0.05 * sin(bend * 2.3 - time * 0.16);
          const folds =
            0.55 + 0.45 * sin(u * 46 + 5 * sin(u * 6 + time * 0.13) + time * 0.21 * (k + 1));
          const reach = 0.5 + 0.2 * sin(u * 9 - time * 0.09 + k);
          const scale = folds * edgeFade * (0.55 + 0.45 * sin(bend * 0.8 + 1));
          const invReach = 1 / (reach * 0.42);
          // Rows well below the curtain foot contribute virtually nothing (exp(-16) < 1e-7).
          const bottom = Math.min(down - 2, Math.floor((foot + 0.14) * down));
          const split = Math.min(bottom, Math.floor(foot * down));
          // Below the foot: Gaussian edge.
          for (let j = split + 1; j <= bottom; j++) {
            const over = foot - j / down;
            const bright = exp(-((over / 0.035) ** 2));
            const alpha = bright * scale * Math.min(1, (down - 1 - j) / 7);
            const at = (j * across + i) * 4;
            const before = data[at + 3]! / 255;
            const both = before + alpha;
            if (both < 0.004) continue;
            const inv = 1 / both;
            data[at] = (data[at]! * before + 96 * alpha) * inv;
            data[at + 1] = (data[at + 1]! * before + 240 * alpha) * inv;
            data[at + 2] = (data[at + 2]! * before + 190 * alpha) * inv;
            data[at + 3] = Math.min(1, both) * 255;
          }
          // Above the foot: exponential fade with height (computed incrementally upward).
          if (split >= 0) {
            const stepDecay = exp(-invReach / down);
            let bright = exp(-(foot - split / down) * invReach);
            for (let j = split; j >= 0; j--) {
              const over = foot - j / down;
              const alpha = bright * scale * Math.min(1, (down - 1 - j) / 7);
              bright *= stepDecay;
              const at = (j * across + i) * 4;
              const before = data[at + 3]! / 255;
              const both = before + alpha;
              if (both < 0.004) continue;
              // Green where it hangs lowest, and violet high up.
              const high = Math.min(1, over / 0.42);
              const inv = 1 / both;
              data[at] = (data[at]! * before + (96 + 88 * high) * alpha) * inv;
              data[at + 1] = (data[at + 1]! * before + (240 - 118 * high) * alpha) * inv;
              data[at + 2] = (data[at + 2]! * before + (190 + 62 * high) * alpha) * inv;
              data[at + 3] = Math.min(1, both) * 255;
            }
          }
        }
      }
      silk.putImageData(silkSheet!, 0, 0);
      paint.globalAlpha = strength * (night ? 0.62 : 0.5);
      paint.drawImage(silk.canvas, 0, 0, width, height * 0.74);
    },
  };

  return {
    draw(air: Air, spell: Spell, dt: number, time: number) {
      let any = false;
      for (const name of Object.keys(shown) as (keyof typeof shown)[]) {
        const wanted = +(spell.sight === name);
        shown[name] = Math.min(1, Math.max(0, shown[name] + (wanted ? dt : -dt) / 3));
        if (!shown[name]) continue;
        any = true;
        air.paint.setTransform(air.scale, 0, 0, air.scale, 0, 0);
        draws[name](air, shown[name], dt, time);
      }
      return any;
    },
  };
}
