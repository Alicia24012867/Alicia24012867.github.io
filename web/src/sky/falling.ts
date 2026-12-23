import type { Spell } from './weather';

/** A sky, or the sea, that weather is painted into: a canvas over it, in CSS pixels. */
export interface Air {
  paint: CanvasRenderingContext2D;
  /** Pixels of the canvas to one of the page. */
  scale: number;
  width: number;
  height: number;
  /** The breeze, in pixels a second to the right. */
  wind: number;
  night: boolean;
  /** How much plainer than usual everything is drawn, where the view behind it would hide it. */
  bold?: number;
  /** Where the water begins, in a view of the sea. */
  horizon?: number;
  /** The umbrella in the picture, when it is up (umbrella.ts). */
  umbrella?: Umbrella;
}
export interface Umbrella {
  /** How high the cloth is over a place on the page, or nothing where it is not. */
  topAt(x: number): number | undefined;
  /** Whether a place is kept dry, when rain drifts so far to the side for each pixel it falls. */
  covers(x: number, y: number, slant: number): boolean;
  /** Where water runs off it. */
  tips: { x: number; y: number }[];
}
type Drop = { x: number; y: number; depth: number; swing: number };
type Splash = { x: number; y: number; age: number; size: number };
type Drip = { x: number; y: number; from: number; speed: number; swells: number };

const circle = Math.PI * 2;
/** Near, further and far: each is drawn in one go. */
const depths = [0.25, 0.6, 1];

/**
 * Rain and snow for a sky, as much of each as the weather has. They come and go little by little, but
 * a sky that opens in the middle of them is full of them.
 */
export function falling() {
  let begun = false;
  const drops: Drop[] = [];
  const flakes: Drop[] = [];
  let splashes: Splash[] = [];
  let rings: Splash[] = [];
  let drips: Drip[] = [];
  let [rain, snow] = [0, 0];

  /** Lets as many fall as there should be: new ones begin over the sky, wherever it reaches. */
  function keep(all: Drop[], many: number, { width, height }: Air) {
    while (all.length < many)
      all.push({
        x: Math.random() * width * 1.3 - width * 0.15,
        y: Math.random() * height * (begun ? -0.5 : 1),
        depth: depths[Math.floor(Math.random() ** 1.5 * 3)]!,
        swing: Math.random() * circle,
      });
    if (all.length > many) all.length = many;
  }
  /** How many a sky of this size holds, when a wide homepage holds so many. */
  const crowd = (many: number, { width, height }: Air) =>
    Math.round(many * Math.min(1.6, (width / 1440) ** 0.75 * (height / 760) ** 0.6));
  const again = (drop: Drop, { width }: Air) => {
    drop.x = Math.random() * width * 1.3 - width * 0.15;
    drop.y = -10 - Math.random() * 60;
  };

  function drawRain(air: Air, dt: number) {
    const { paint, width, wind, night, bold = 1, horizon, umbrella } = air;
    keep(drops, crowd(660 * rain ** 1.25, air), air);
    paint.lineCap = 'round';
    for (const depth of depths) {
      const speed = 560 + 620 * depth;
      const slant = (wind * (0.9 + depth * 0.5)) / speed + 0.02;
      const long = (9 + 21 * depth) * (0.7 + 0.6 * rain);
      const line = new Path2D();
      for (const drop of drops) {
        if (drop.depth !== depth) continue;
        const from = drop.y;
        drop.y += speed * dt;
        drop.x += speed * slant * dt;
        const cloth = umbrella?.topAt(drop.x);
        // It ends on the umbrella, or in the sea: the nearer, the closer to the shore.
        if (cloth !== undefined && from < cloth && drop.y >= cloth) {
          if (splashes.length < 50) splashes.push({ x: drop.x, y: cloth, age: 0, size: depth });
          again(drop, air);
          continue;
        }
        const ground = horizon
          ? horizon + (air.height - horizon) * (0.04 + 0.7 * depth)
          : air.height;
        if (drop.y - long > ground || drop.x > width * 1.16) {
          again(drop, air);
          continue;
        }
        if (umbrella?.covers(drop.x, drop.y, slant)) continue;
        line.moveTo(drop.x, drop.y);
        line.lineTo(drop.x - long * slant, drop.y - long);
      }
      // A line of water: its shade, and beside it the light in it.
      paint.lineWidth = 0.7 + 0.75 * depth;
      paint.strokeStyle = night ? '#a9c4f5' : '#5f86b4';
      paint.globalAlpha = Math.min(1, ((night ? 0.16 : 0.13) + 0.24 * depth) * bold);
      paint.stroke(line);
      if (depth < 0.5) continue;
      paint.translate(0.9, 0);
      paint.lineWidth = 0.6 + 0.3 * depth;
      paint.strokeStyle = '#fff';
      paint.globalAlpha = Math.min(1, (night ? 0.16 : 0.5) * depth * bold);
      paint.stroke(line);
      paint.translate(-0.9, 0);
    }
  }

  /** The rings that drops leave on the water, flat as it lies: small far out, and larger near. */
  function drawRings(air: Air, dt: number) {
    const { paint, width, height, night } = air;
    const horizon = air.horizon!;
    const often = crowd(150 * rain, air);
    for (let left = often * dt; Math.random() < left; left--) {
      const near = Math.random();
      rings.push({
        x: Math.random() * width,
        y: horizon + (height - horizon) * (0.04 + 0.72 * near ** 1.2),
        age: 0,
        size: 0.3 + near,
      });
    }
    paint.strokeStyle = night ? '#d5e2ff' : '#fff';
    rings = rings.filter((ring) => (ring.age += dt / 0.85) < 1);
    for (const { x, y, age, size } of rings) {
      paint.globalAlpha = 0.75 * (1 - age);
      paint.lineWidth = 0.6 + 0.7 * size;
      paint.beginPath();
      paint.ellipse(x, y, (2 + 15 * age) * size, (0.6 + 4.2 * age) * size, 0, 0, circle);
      paint.stroke();
    }
  }

  /** Drops that spring up from the umbrella, and those that run together at its tips and fall. */
  function drawSplashes({ paint, night, umbrella, height }: Air, dt: number) {
    paint.fillStyle = paint.strokeStyle = night ? '#dfe9ff' : '#7ea6d2';
    splashes = splashes.filter((splash) => (splash.age += dt / 0.32) < 1);
    for (const { x, y, age, size } of splashes) {
      paint.globalAlpha = 0.8 * (1 - age);
      const up = 9 * size * 4 * age * (1 - age);
      paint.beginPath();
      for (const side of [-1, 0.3, 1]) {
        paint.moveTo(x + side * 11 * size * age + 1, y - up);
        paint.arc(x + side * 11 * size * age, y - up * (side === 0.3 ? 1.5 : 1), 0.9, 0, circle);
      }
      paint.fill();
    }
    const tips = umbrella?.tips ?? [];
    for (const { x, y } of tips)
      if (Math.random() < rain * 0.9 * dt) drips.push({ x, y, from: y, speed: 0, swells: 0 });
    const far = height * 0.42;
    drips = drips.filter(({ y, from }) => y < from + far);
    for (const drip of drips) {
      // It hangs there until it is heavy enough, is drawn out long, and lost among the rain.
      if ((drip.swells += dt / 0.7) >= 1) drip.y += (drip.speed += 900 * dt) * dt;
      const long = Math.min(6, drip.speed * 0.013);
      const size = (1.8 * Math.min(1, drip.swells)) / (1 + 0.14 * long);
      paint.globalAlpha = 0.8 * (1 - (drip.y - drip.from) / far);
      paint.beginPath();
      paint.ellipse(drip.x, drip.y + size, size * 0.85, size + long, 0, 0, circle);
      paint.fill();
    }
  }

  function drawSnow(air: Air, dt: number, time: number) {
    const { paint, width, height, wind, night, bold = 1, horizon, umbrella } = air;
    keep(flakes, crowd(640 * snow ** 1.2, air), air);
    for (const depth of depths) {
      const shape = new Path2D();
      const size = 0.7 + 2.5 * depth * depth;
      for (const flake of flakes) {
        if (flake.depth !== depth) continue;
        const speed = (30 + 52 * depth) * (0.8 + 0.5 * snow);
        const from = flake.y;
        flake.y += speed * dt;
        flake.x += (wind * (0.5 + 0.5 * depth) + 20 * Math.sin(time * 1.1 + flake.swing)) * dt;
        const cloth = umbrella?.topAt(flake.x);
        const lands = cloth !== undefined && from < cloth && flake.y >= cloth;
        const ground = horizon ? horizon + (height - horizon) * (0.04 + 0.75 * depth) : height;
        if (lands || flake.y > ground || flake.x > width * 1.16) {
          again(flake, air);
          continue;
        }
        if (umbrella?.covers(flake.x, flake.y, 0.3)) continue;
        // Those nearest are not all of one size.
        const own = size * (0.78 + 0.5 * Math.abs(Math.sin(flake.swing * 7)));
        shape.moveTo(flake.x + own, flake.y);
        shape.arc(flake.x, flake.y, own, 0, circle);
      }
      // By day a little of their shade shows them against the white of the clouds.
      if (!night) {
        paint.strokeStyle = '#7fa9d6';
        paint.lineWidth = 0.9;
        paint.globalAlpha = 0.5;
        paint.stroke(shape);
      }
      paint.fillStyle = '#fff';
      paint.globalAlpha = night ? Math.min(0.95, (0.35 + 0.45 * depth) * bold) : 0.95;
      paint.fill(shape);
    }
  }

  return {
    /** Draws what falls now, and says whether there was anything. */
    draw(air: Air, spell: Spell, dt: number, time: number) {
      const near = begun ? 1 - Math.exp(-dt / 1.7) : 1;
      rain += ((spell.rain ?? 0) - rain) * near;
      snow += ((spell.snow ?? 0) - snow) * near;
      if (rain < 0.004 && snow < 0.004 && !drips.length) {
        begun = true;
        return false;
      }
      const { paint, scale } = air;
      paint.setTransform(scale, 0, 0, scale, 0, 0);
      if (snow >= 0.004) drawSnow(air, dt, time);
      if (rain >= 0.004) drawRain(air, dt);
      if (air.horizon && (rings.length || rain > 0.01)) drawRings(air, dt);
      if (!air.horizon) drawSplashes(air, dt);
      begun = true;
      return true;
    },
  };
}
