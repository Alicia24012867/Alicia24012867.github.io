import type { Spell } from './weather';

/** A sky that weather is painted into: a canvas over it, in CSS pixels. */
export interface Air {
  paint: CanvasRenderingContext2D;
  /** Pixels of the canvas to one of the page. */
  scale: number;
  width: number;
  height: number;
  /** The breeze, in pixels a second to the right. */
  wind: number;
  night: boolean;
  /** How tall the picture behind the words is, when it ends before the foreground. */
  pictureHeight?: number;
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
type Drop = {
  x: number;
  y: number;
  depth: number;
  swing: number;
  fallFactor: number;
  sizeFactor: number;
};
type Splash = { x: number; y: number; age: number; size: number };
type Drip = { x: number; y: number; from: number; speed: number; swells: number };

const circle = Math.PI * 2;
/** Far, middle and near: each is drawn in one go. */
const depths = [0.25, 0.6, 1] as const;
const [background, middle] = depths;

/**
 * Rain and snow for a sky, as much of each as the weather has. They come and go little by little, but
 * a sky that opens in the middle of them is full of them.
 */
export function falling(distant?: HTMLCanvasElement | null) {
  let begun = false;
  const back = distant?.getContext('2d');
  const drops: Drop[] = [];
  const flakes: Drop[] = [];
  let splashes: Splash[] = [];
  let drips: Drip[] = [];
  let [rain, snow] = [0, 0];

  /** Lets as many fall as there should be: new ones begin over the sky, wherever it reaches. */
  function keep(all: Drop[], many: number, { width, height }: Air) {
    while (all.length < many) {
      const x = Math.random() * width * 1.3 - width * 0.15;
      const y = Math.random() * height * (begun ? -0.5 : 1);
      const depth = depths[Math.floor(Math.random() ** 1.5 * 3)]!;
      const swing = Math.random() * circle;
      all.push({
        x,
        y,
        depth,
        swing,
        fallFactor: 1 + 0.15 * Math.cos(swing),
        sizeFactor: 0.82 + 0.38 * Math.abs(Math.sin(swing * 7)),
      });
    }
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
    const { paint, width, height, wind, night, umbrella } = air;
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
        // It ends on the umbrella, if that is under it.
        if (cloth !== undefined && from < cloth && drop.y >= cloth) {
          if (splashes.length < 50) splashes.push({ x: drop.x, y: cloth, age: 0, size: depth });
          again(drop, air);
          continue;
        }
        if (drop.y - long > height || drop.x > width * 1.16) {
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
      paint.globalAlpha = (night ? 0.16 : 0.13) + 0.24 * depth;
      paint.stroke(line);
      if (depth < 0.5) continue;
      paint.translate(0.9, 0);
      paint.lineWidth = 0.6 + 0.3 * depth;
      paint.strokeStyle = '#fff';
      paint.globalAlpha = (night ? 0.16 : 0.5) * depth;
      paint.stroke(line);
      paint.translate(-0.9, 0);
    }
  }

  /** Drops that spring up from the umbrella, and those that run together at its tips and fall. */
  function drawSplashes({ paint, night, umbrella, height }: Air, dt: number) {
    const tips = umbrella?.tips ?? [];
    if (rain >= 0.004) {
      for (const { x, y } of tips)
        if (Math.random() < rain * 0.9 * dt) drips.push({ x, y, from: y, speed: 0, swells: 0 });
    }
    if (!splashes.length && !drips.length) return;
    paint.fillStyle = paint.strokeStyle = night ? '#dfe9ff' : '#7ea6d2';
    if (splashes.length) {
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
    }
    if (drips.length) {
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
  }

  function drawSnow(air: Air, dt: number, time: number) {
    const { width, height, scale, wind, night, umbrella } = air;
    // The back layer follows the picture, which ends above the words on narrow screens.
    // Only allocate its backing store while there is snow.
    if (back && distant) {
      const high = air.pictureHeight ?? height;
      if (distant.width !== Math.round(width * scale)) distant.width = Math.round(width * scale);
      if (distant.height !== Math.round(high * scale)) distant.height = Math.round(high * scale);
      back.setTransform(scale, 0, 0, scale, 0, 0);
      back.clearRect(0, 0, width, high);
    }

    keep(flakes, crowd(720 * snow ** 1.15, air), air);
    for (const depth of depths) {
      // Distant flakes pass behind the figure. Only the middle layer lands on the
      // umbrella. A few nearer flakes can drift across the cloth and the sheltered area.
      const paint = depth === background && back ? back : air.paint;
      const shelter = depth === middle ? umbrella : undefined;
      const speed = (18 + 46 * depth) * (0.85 + 0.35 * snow);
      const size = 0.48 + 1.23 * depth ** 2;
      const shape = new Path2D();
      for (const flake of flakes) {
        if (flake.depth !== depth) continue;
        const from = flake.y;
        const sway = Math.sin(time * (0.6 + 0.55 * depth) + flake.swing);
        flake.y += speed * flake.fallFactor * dt;
        flake.x += (wind * (0.14 + 0.68 * depth) + 16 * depth * sway) * dt;
        const cloth = shelter?.topAt(flake.x);
        const lands = cloth !== undefined && from < cloth && flake.y >= cloth;
        if (lands || flake.y > height + 4) {
          again(flake, air);
          continue;
        }
        // Re-enter upwind, so even a long spell leaves no empty wedge on the left.
        if (flake.x > width * 1.15) flake.x -= width * 1.3;
        if (shelter?.covers(flake.x, flake.y, 0.3)) continue;
        const own = size * flake.sizeFactor;
        shape.moveTo(flake.x + own, flake.y);
        shape.arc(flake.x, flake.y, own, 0, circle);
      }
      // A cool soft edge, just enough to show against the clouds by day.
      paint.strokeStyle = night ? '#b5d7ff' : '#6894c6';
      paint.lineWidth = 0.45 + depth;
      paint.globalAlpha = night ? 0.09 : 0.32;
      paint.stroke(shape);
      paint.fillStyle = '#f5faff';
      paint.globalAlpha = (night ? 0.26 : 0.49) + 0.36 * depth;
      paint.fill(shape);
    }
  }

  return {
    /** Draws what falls now, and says whether there was anything. */
    draw(air: Air, spell: Spell, dt: number, time: number) {
      const near = begun ? 1 - Math.exp(-dt / 1.7) : 1;
      rain += ((spell.rain ?? 0) - rain) * near;
      snow += ((spell.snow ?? 0) - snow) * near;
      if (snow < 0.004 && (flakes.length || distant?.width)) {
        flakes.length = 0;
        if (distant) distant.width = distant.height = 0;
      }
      if (rain < 0.004 && snow < 0.004 && !drips.length) {
        begun = true;
        return false;
      }
      const { paint, scale } = air;
      paint.setTransform(scale, 0, 0, scale, 0, 0);
      if (snow >= 0.004) drawSnow(air, dt, time);
      if (rain >= 0.004) drawRain(air, dt);
      drawSplashes(air, dt);
      begun = true;
      return true;
    },
  };
}
