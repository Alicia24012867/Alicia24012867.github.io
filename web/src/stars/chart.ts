import { homes, named } from './catalogue.ts';
import type { Blossom } from './branch.ts';
import {
  direction,
  dot,
  fromEcliptic,
  lowered,
  overhead,
  planets,
  towards,
  turned,
  type Matrix,
  type Place,
  type Planet,
  type Vector,
} from './heavens.ts';
import type { Meteor } from './meteors.ts';
import { constellations, hues, stars } from './starlight.ts';
import { placeOf, type Thing } from './told.ts';

/**
 * The sky, drawn as it stands over a place: seen from the shore, with the horizon of the sea along
 * the lower edge. By night the stars shine on the dark; in the light theme they are ink and
 * watercolour, as in an old atlas.
 */

export interface Scene {
  date: Date;
  place: Place;
  /** Which way we look, in degrees from north through east. */
  bearing: number;
  /** How far up the sky is in sight, in degrees: 90 is right overhead. */
  top: number;
  night: boolean;
  blossoms: readonly Blossom[];
  /** What each document's petal is painted with: a colour of `petalHues`. */
  hueOf: readonly number[];
  /** The document whose petal is lit up. */
  lit?: number | undefined;
  chosen?: Thing | undefined;
  /** What the pointer is at, which gives its name. */
  near?: Thing | undefined;
  /** Where words stand over the sky, which it keeps quiet behind. */
  quiet: readonly { x: number; y: number; width: number; height: number }[];
  /** Printed, with nothing over it, and with the points of the compass along the horizon. */
  paper: boolean;
}
interface Spot {
  x: number;
  y: number;
  /** How high it stands, as the sine of the angle: 0 on the horizon. */
  up: number;
}

export const petalHues = [
  { night: '#ffb3cf', day: '#ea7ea5' },
  { night: '#a9c4ff', day: '#6a8fe6' },
];
const planetHues: Record<Planet, { night: string; day: string }> = {
  Mercury: { night: '#e6dccf', day: '#9a8f86' },
  Venus: { night: '#fffbe6', day: '#e0ab3c' },
  Mars: { night: '#ff9f7d', day: '#d9583c' },
  Jupiter: { night: '#ffe6bd', day: '#cf8d3d' },
  Saturn: { night: '#f6dc9c', day: '#bd9a3a' },
};
const inks = {
  night: {
    line: '159, 186, 245',
    name: '184, 204, 248',
    gold: '255, 226, 160',
    dust: '212, 222, 255',
    bloom: '255, 196, 218',
  },
  day: {
    line: '64, 104, 176',
    name: '66, 98, 158',
    gold: '201, 140, 32',
    dust: '78, 112, 190',
    bloom: '196, 84, 126',
  },
};
type Ink = (typeof inks)['night'];

const things: readonly Thing[] = [
  { kind: 'sun' },
  { kind: 'moon' },
  ...planets.map((planet) => ({ kind: 'planet', planet }) as const),
  ...named.map(([star]) => ({ kind: 'star', star }) as const),
];
const nameOf = (thing: Thing) =>
  thing.kind === 'star'
    ? named.find(([star]) => star === thing.star)?.[1]
    : thing.kind === 'planet'
      ? thing.planet
      : undefined;

/** How large a star is drawn, in pixels from its middle. */
const sizeOf = (magnitude: number) => 0.62 + 2.5 * Math.max(0, (5.1 - magnitude) / 6.6) ** 1.7;

/** The same chances every time, for what is strewn. */
function chances(seed: number) {
  return () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
}

/** A direction by its place along the Milky Way and off it, in degrees. */
const galaxy = (() => {
  const pole = direction(192.86, 27.13);
  const centre = direction(266.41, -28.94);
  const side: Vector = [
    pole[1] * centre[2] - pole[2] * centre[1],
    pole[2] * centre[0] - pole[0] * centre[2],
    pole[0] * centre[1] - pole[1] * centre[0],
  ];
  return (along: number, off: number): Vector => {
    const [a, b] = [(along * Math.PI) / 180, (off * Math.PI) / 180];
    const [x, y, z] = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
    return [0, 1, 2].map((i) => centre[i]! * x + side[i]! * y + pole[i]! * z) as unknown as Vector;
  };
})();
/** The Milky Way: drops of colour, the dark lane that is lifted out of them, and dust of stars. */
const milk = (() => {
  const chance = chances(20_061);
  const spread = () => (chance() + chance() + chance() - 1.5) / 1.5;
  // Brightest towards its heart in the Archer, with a second swell in the Swan.
  const strength = (along: number) => {
    const from = (to: number) => Math.abs(((along - to + 540) % 360) - 180);
    return (
      0.34 + 0.66 * Math.exp(-((from(4) / 42) ** 2)) + 0.36 * Math.exp(-((from(80) / 22) ** 2))
    );
  };
  const strewn = (count: number) => {
    const places: { along: number; much: number }[] = [];
    while (places.length < count) {
      const along = chance() * 360;
      const much = strength(along);
      if (chance() < much) places.push({ along, much });
    }
    return places;
  };
  // Its middle wanders a little, as a brush does that is drawn right round the sky.
  const middle = (along: number) => Math.sin(along / 9) * 1.1 + Math.sin(along / 23 + 1) * 1.6;
  return {
    drops: strewn(620).map(({ along, much }) => ({
      at: galaxy(along, middle(along) + spread() * (7 + 9 * much)),
      radius: 2.6 + chance() * 5.4,
      strength: 0.35 + much * 0.65,
      hue: Math.floor(chance() * 4),
    })),
    // Small bright clouds of stars that the eye cannot tell apart.
    clouds: strewn(520).map(({ along, much }) => ({
      at: galaxy(along, middle(along) + spread() * (3 + 5 * much)),
      radius: 0.7 + chance() * 1.7,
      strength: 0.3 + much * chance() * 0.9,
    })),
    lane: Array.from({ length: 230 }, () => {
      const along = chance() * 124 - 34;
      return {
        at: galaxy(along, middle(along) + 0.8 + Math.sin(along / 5) * 0.8 + spread() * 2.2),
        radius: 0.7 + chance() * 2,
      };
    }),
    dust: strewn(3400).map(({ along, much }) => ({
      at: galaxy(along, middle(along) + spread() * (8 + 11 * much)),
      light: 0.14 + chance() ** 3 * 0.66,
    })),
  };
})();
const milkHues = {
  night: ['#6f8cf0', '#8f7be8', '#c98be0', '#5fa8ec', '#dfe4ff'],
  day: ['#a3c4f6', '#bfb2f4', '#f2b1ce', '#9ed3f3', '#b9a8ee'],
};
/** The path that the sun, the moon and the planets keep to, and the equator of the sky. */
const round = (at: (angle: number) => Vector) => Array.from({ length: 91 }, (_, i) => at(i * 4));
const sunsWay = round((angle) => fromEcliptic(angle, 0));
const equator = round((angle) => direction(angle, 0));

/** A soft round drop of one colour, painted once and stamped wherever one is needed. */
function drop(colour: string, core: number, size = 64) {
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = size;
  const paint = stamp.getContext('2d')!;
  const fade = paint.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fade.addColorStop(0, colour);
  fade.addColorStop(core, colour);
  fade.addColorStop(core + (1 - core) * 0.22, `${colour}66`);
  fade.addColorStop(core + (1 - core) * 0.55, `${colour}1c`);
  fade.addColorStop(1, `${colour}00`);
  paint.fillStyle = fade;
  paint.fillRect(0, 0, size, size);
  return stamp;
}
/** How much smaller than the sky the Milky Way is washed in. */
const washed = 2.5;
const theme = (night: boolean) => (night ? 'night' : 'day');
const stamps = (night: boolean) => ({
  stars: hues.map((hue) => drop(hue[theme(night)], night ? 0.16 : 0.24)),
  milk: milkHues[theme(night)].map((colour) => drop(colour, 0)),
  petals: petalHues.map((hue) => drop(hue[theme(night)], 0.2)),
  planets: Object.fromEntries(
    planets.map((planet) => [planet, drop(planetHues[planet][theme(night)], 0.3)]),
  ) as Record<Planet, HTMLCanvasElement>,
});

type Stamps = ReturnType<typeof stamps>;
/** Pixels for one radian along the horizon, where the sky is in sight up to `top` degrees. */
const scaleOf = (height: number, top: number) => height / (2 * Math.tan((top * Math.PI) / 360));
const upright: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export class StarChart {
  private width = 0;
  /** From the top of the chart to the horizon at its foot. */
  private height = 0;
  private dots = 1;
  private readonly paint: CanvasRenderingContext2D;
  private readonly glimmer: CanvasRenderingContext2D;
  private readonly wash = document.createElement('canvas');
  private readonly stamps = new Map<boolean, Stamps>();
  private scene?: Scene;
  private over = upright;
  /** How the heavens stood when the trails of the stars were last drawn on. */
  private before?: Matrix | undefined;
  private scale = 1;
  private ahead: Vector = [0, 1, 0];
  private right: Vector = [1, 0, 0];
  private twinkling: (Spot & { size: number; hue: number; turn: number })[] = [];
  /** The constellation under the pointer, which is brought out. */
  private figure = -1;

  constructor(
    private readonly sky: HTMLCanvasElement,
    private readonly glints: HTMLCanvasElement,
  ) {
    this.paint = sky.getContext('2d')!;
    this.glimmer = glints.getContext('2d')!;
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.dots = Math.min(2, window.devicePixelRatio || 1);
    for (const canvas of [this.sky, this.glints]) {
      canvas.width = Math.round(width * this.dots);
      canvas.height = Math.round(height * this.dots);
    }
    this.wash.width = Math.ceil(width / washed);
    this.wash.height = Math.ceil(height / washed);
  }

  /** Where a direction over the ground is on the chart: the horizon runs along its foot. */
  private onChart(ground: Vector): Spot | undefined {
    const ahead = dot(this.ahead, ground);
    if (ahead < -0.35) return;
    const by = (2 * this.scale) / (1 + ahead);
    return {
      x: this.width / 2 + dot(this.right, ground) * by,
      y: this.height - ground[2] * by,
      up: ground[2],
    };
  }
  /** Where a place in the heavens is on the chart now. */
  spot(at: Vector) {
    return this.onChart(turned(this.over, at));
  }
  /** Where something is that can be asked about. */
  spotOf(thing: Thing) {
    const ground = turned(this.over, placeOf(thing, this.scene?.date ?? new Date(), stars));
    return this.onChart(thing.kind === 'moon' ? lowered(ground) : ground);
  }
  /** Where the horizon is in a direction. */
  foot(bearing: number) {
    return this.onChart(towards(bearing, 0));
  }
  /** The bearing and height that a point of the chart stands for. */
  aim(x: number, y: number) {
    const across = (x - this.width / 2) / (2 * this.scale);
    const up = (this.height - y) / (2 * this.scale);
    const far = across * across + up * up;
    return {
      bearing: (this.scene?.bearing ?? 180) + (Math.atan2(2 * across, 1 - far) * 180) / Math.PI,
      height: (Math.asin((2 * up) / (1 + far)) * 180) / Math.PI,
    };
  }
  /** Degrees of bearing for a pixel, half way up a chart that reaches up to `top` degrees. */
  degreesPerPixel(top: number) {
    return ((180 / Math.PI) * 1.12) / scaleOf(this.height, top);
  }

  /** How much of the sky is to be seen at a point: none behind words, and little under the header. */
  open(x: number, y: number) {
    if (this.scene?.paper) return 1;
    let open = Math.min(1, Math.max(0, (y - 44) / 52));
    for (const box of this.scene?.quiet ?? []) {
      const across = Math.max(box.x - x, x - box.x - box.width, 0);
      const up = Math.max(box.y - y, y - box.y - box.height, 0);
      open = Math.min(open, Math.hypot(across, up) / 44);
    }
    return open;
  }
  /** What there is to ask about nearest to a point, no more than `within` pixels away. */
  nearest(x: number, y: number, within: number) {
    let found: Thing | undefined;
    for (const thing of things) {
      const spot = this.spotOf(thing);
      if (!spot || spot.up < 0.06) continue;
      const wide = thing.kind === 'moon' || thing.kind === 'sun' ? 14 : 0;
      const far = Math.hypot(spot.x - x, spot.y - y) - wide;
      if (far < within) [found, within] = [thing, far];
    }
    return found;
  }
  /** Brings out the constellation whose lines are nearest to a point; tells whether it is another. */
  bringOut(x: number, y: number) {
    let found = -1;
    let within = 24;
    constellations.forEach(({ chains }, i) => {
      for (const chain of chains)
        for (let j = 1; j < chain.length; j++) {
          const a = this.spot(stars[chain[j - 1]!]!.at);
          const b = this.spot(stars[chain[j]!]!.at);
          if (!a || !b || Math.min(a.up, b.up) < 0.05) continue;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const way = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1);
          const on = Math.min(1, Math.max(0, way));
          const far = Math.hypot(a.x + dx * on - x, a.y + dy * on - y);
          if (far < within) [found, within] = [i, far];
        }
    });
    const another = found !== this.figure;
    this.figure = found;
    return another;
  }

  show(scene: Scene) {
    if (!this.width) return;
    this.scene = scene;
    const bearing = (scene.bearing * Math.PI) / 180;
    this.ahead = [Math.sin(bearing), Math.cos(bearing), 0];
    this.right = [Math.cos(bearing), -Math.sin(bearing), 0];
    this.over = overhead(scene.date, scene.place);
    this.scale = scaleOf(this.height, scene.top);
    if (!this.stamps.has(scene.night)) this.stamps.set(scene.night, stamps(scene.night));

    const { paint } = this;
    const ink = inks[theme(scene.night)];
    const stamp = this.stamps.get(scene.night)!;
    paint.setTransform(this.dots, 0, 0, this.dots, 0, 0);
    paint.globalAlpha = 1;
    paint.clearRect(0, 0, this.width, this.height);
    this.drawMilk(stamp, ink);
    this.drawWays(ink);
    this.drawFigures(ink, scene);
    this.drawStars(stamp.stars, scene.night);
    this.drawPlanets(stamp.planets, ink);
    this.quieten(scene);
    this.drawBranch(stamp.petals, ink, scene);
    if (scene.near) this.drawName(scene.near, ink);
    if (scene.chosen) this.drawRing(scene.chosen, ink);
    if (scene.paper) this.drawHorizon(ink);
  }
  private drawHorizon(ink: Ink) {
    const { paint } = this;
    paint.fillStyle = `rgb(${ink.name})`;
    paint.fillRect(0, this.height - 1, this.width, 1);
    paint.font = "italic 600 19px 'Playfair Display', serif";
    paint.textAlign = 'center';
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((letters, i) => {
      const foot = this.foot(i * 45);
      if (foot && foot.x > 14 && foot.x < this.width - 14)
        paint.fillText(letters, foot.x, this.height - 10);
    });
  }

  /** How clearly something shows at a height: it sinks into the haze over the sea. */
  private clear(up: number) {
    const part = Math.min(1, Math.max(0, (up - 0.045) / 0.2));
    return part * part * (3 - 2 * part);
  }

  /** The Milky Way, washed in small and laid on large, so that it is soft. */
  private drawMilk({ milk: colours }: Stamps, ink: Ink) {
    const { paint } = this;
    const wash = this.wash.getContext('2d')!;
    const { night } = this.scene!;
    wash.setTransform(1 / washed, 0, 0, 1 / washed, 0, 0);
    wash.globalCompositeOperation = 'source-over';
    wash.clearRect(0, 0, this.width, this.height);
    const lay = (at: Vector, radius: number, alpha: number, colour: HTMLCanvasElement) => {
      const spot = this.spot(at);
      if (!spot || spot.up < -0.05) return;
      // Things near the top of the sky are drawn larger, as on any flat map of it.
      const size = ((radius * Math.PI) / 180) * this.scale * (1 + spot.up * 0.5) * 2;
      if (Math.abs(spot.x - this.width / 2) > this.width / 2 + size) return;
      wash.globalAlpha = Math.min(1, alpha * this.clear(spot.up + 0.03));
      wash.drawImage(colour, spot.x - size, spot.y - size, size * 2, size * 2);
    };
    for (const { at, radius, strength, hue } of milk.drops)
      lay(at, radius, strength * (night ? 0.2 : 0.28), colours[hue]!);
    for (const { at, radius, strength } of milk.clouds)
      lay(at, radius, strength * (night ? 0.13 : 0.2), colours[4]!);
    wash.globalCompositeOperation = 'destination-out';
    for (const { at, radius } of milk.lane) lay(at, radius, night ? 0.34 : 0.38, colours[0]!);
    paint.drawImage(this.wash, 0, 0, this.width, this.height);

    for (const { at, light } of milk.dust) {
      const spot = this.spot(at);
      if (!spot || spot.up < 0.05 || spot.x < 0 || spot.x > this.width) continue;
      paint.fillStyle = `rgba(${ink.dust}, ${light * this.clear(spot.up)})`;
      paint.fillRect(spot.x, spot.y, 1.1, 1.1);
    }
  }

  /** Two great circles, faintly: the way of the sun, in gold, and the equator of the sky. */
  private drawWays(ink: Ink) {
    const { paint } = this;
    const haze = (colour: string, alpha: number) => {
      const fade = paint.createLinearGradient(0, this.height - 40, 0, this.height - 190);
      fade.addColorStop(0, `rgba(${colour}, 0)`);
      fade.addColorStop(1, `rgba(${colour}, ${alpha})`);
      return fade;
    };
    const trace = (way: readonly Vector[]) => {
      let last: Spot | undefined;
      paint.beginPath();
      for (const at of way) {
        const spot = this.spot(at);
        if (spot && last && Math.abs(spot.x - last.x) < this.width) paint.lineTo(spot.x, spot.y);
        else if (spot) paint.moveTo(spot.x, spot.y);
        last = spot;
      }
      paint.stroke();
    };
    paint.lineWidth = 1;
    paint.strokeStyle = haze(ink.line, 0.13);
    trace(equator);
    paint.setLineDash([1, 8]);
    paint.lineCap = 'round';
    paint.lineWidth = 1.7;
    paint.strokeStyle = haze(ink.gold, 0.5);
    trace(sunsWay);
    paint.setLineDash([]);
  }

  private drawFigures(ink: Ink, { blossoms, chosen }: Scene) {
    const { paint } = this;
    const hearts = blossoms.map(({ heart }) => this.spot(heart));
    // Behind the blossoms and their name.
    const under = (x: number, y: number) =>
      hearts.some(
        (heart) =>
          heart &&
          Math.abs(heart.x - x) < this.scale * 0.24 &&
          y > heart.y - this.scale * 0.17 &&
          y < heart.y + this.scale * 0.17 + 48,
      );
    const home = chosen?.kind === 'star' ? homes[chosen.star] : undefined;
    paint.lineCap = 'round';
    paint.textAlign = 'center';
    constellations.forEach(({ name, chains }, i) => {
      const out = i === this.figure || name === home;
      let [x, y, up, count] = [0, 0, 0, 0];
      for (const chain of chains) {
        let last: (Spot & { gap: number }) | undefined;
        for (const star of chain) {
          const { at, magnitude } = stars[star]!;
          const spot = this.spot(at);
          const here = spot && { ...spot, gap: sizeOf(magnitude) * 2 + 3 };
          if (here && last && Math.max(here.up, last.up) > 0.03) {
            const [dx, dy] = [here.x - last.x, here.y - last.y];
            const far = Math.hypot(dx, dy);
            // What lies behind us is not drawn right across the sky.
            if (far > last.gap + here.gap && far < this.width) {
              const shown = this.clear(Math.min(here.up, last.up));
              paint.strokeStyle = `rgba(${ink.line}, ${shown * (out ? 0.9 : 0.34)})`;
              paint.lineWidth = out ? 1.4 : 1;
              paint.beginPath();
              paint.moveTo(last.x + (dx * last.gap) / far, last.y + (dy * last.gap) / far);
              paint.lineTo(here.x - (dx * here.gap) / far, here.y - (dy * here.gap) / far);
              paint.stroke();
            }
          }
          if (here) {
            x += here.x;
            y += here.y;
            up += here.up;
            count++;
          }
          last = here;
        }
      }
      if (!count) return;
      [x, y] = [x / count, y / count + 4];
      const shown = this.clear(up / count - 0.05) * this.open(x, y);
      if (shown < 0.1) return;
      const small = this.width < 700;
      paint.font = `italic ${out ? 600 : 500} ${small ? 12 : 13}px 'Playfair Display', serif`;
      paint.fillStyle = `rgba(${ink.name}, ${shown * (out ? 1 : 0.6)})`;
      const wide = paint.measureText(name).width / 2 + 10;
      // Half a name at the edge of the sky says nothing.
      if (x > wide && x < this.width - wide && !under(x, y)) paint.fillText(name, x, y);
    });
  }

  private drawStars(stamp: Stamps['stars'], night: boolean) {
    const { paint } = this;
    this.twinkling = [];
    for (const { at, magnitude, hue } of stars) {
      const spot = this.spot(at);
      if (!spot || spot.up < 0.045 || spot.y < -20) continue;
      if (spot.x < -20 || spot.x > this.width + 20) continue;
      const size = sizeOf(magnitude);
      const shown = this.clear(spot.up);
      const reach = size * (night ? 5.8 : 3.7);
      paint.globalAlpha = shown;
      paint.drawImage(stamp[hue]!, spot.x - reach, spot.y - reach, reach * 2, reach * 2);
      if (magnitude < 1.6) {
        paint.fillStyle = hues[hue]![theme(night)];
        paint.globalAlpha = shown * 0.88;
        sparkle(paint, spot.x, spot.y, size * 3.4);
      }
      if (magnitude < 2.7)
        this.twinkling.push({ ...spot, size, hue, turn: (at[0] + at[1] * 3 + at[2] * 7) * 9 });
    }
    paint.globalAlpha = 1;
  }

  private drawPlanets(stamp: Stamps['planets'], ink: Ink) {
    const { paint } = this;
    for (const planet of planets) {
      const spot = this.spotOf({ kind: 'planet', planet });
      if (!spot || spot.up < 0.045) continue;
      paint.globalAlpha = this.clear(spot.up);
      const reach = planet === 'Venus' || planet === 'Jupiter' ? 15 : 12;
      paint.drawImage(stamp[planet], spot.x - reach, spot.y - reach, reach * 2, reach * 2);
      paint.font = "500 11px 'Noto Sans SC', sans-serif";
      paint.textAlign = 'left';
      paint.fillStyle = `rgba(${ink.name}, 0.95)`;
      paint.fillText(planet, spot.x + 12, spot.y + 4);
    }
    paint.globalAlpha = 1;
  }

  /** Lifts the sky out softly from behind words and blossoms. */
  private quieten({ quiet, blossoms, paper }: Scene) {
    const { paint } = this;
    paint.save();
    paint.globalCompositeOperation = 'destination-out';
    const lift = (x: number, y: number, across: number, up: number, much: number) => {
      paint.setTransform(this.dots, 0, 0, this.dots, 0, 0);
      paint.translate(x, y);
      paint.scale(across, up);
      const fade = paint.createRadialGradient(0, 0, 0.5, 0, 0, 1.15);
      fade.addColorStop(0, `rgba(0, 0, 0, ${much})`);
      fade.addColorStop(0.55, `rgba(0, 0, 0, ${much * 0.72})`);
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      paint.fillStyle = fade;
      paint.fillRect(-1.2, -1.2, 2.4, 2.4);
    };
    for (const { x, y, width, height } of quiet)
      lift(x + width / 2, y + height / 2, width / 2 + 60, height / 2 + 60, 0.82);
    for (const { heart, petals } of blossoms) {
      const middle = this.spot(heart);
      const tip = this.spot(petals[0]!.tip);
      if (!middle || !tip || middle.up < 0) continue;
      const wide = Math.hypot(tip.x - middle.x, tip.y - middle.y) * 1.15;
      lift(middle.x, middle.y, wide, wide, 0.6);
    }
    // The words of the header stand in the top of it.
    if (paper) return paint.restore();
    paint.setTransform(this.dots, 0, 0, this.dots, 0, 0);
    const fade = paint.createLinearGradient(0, 0, 0, 120);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0.75)');
    fade.addColorStop(0.55, 'rgba(0, 0, 0, 0.6)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    paint.fillStyle = fade;
    paint.fillRect(0, 0, this.width, 120);
    paint.restore();
  }

  private drawBranch(stamp: Stamps['petals'], ink: Ink, { blossoms, hueOf, lit, night }: Scene) {
    const { paint } = this;
    const trace = (line: readonly Vector[]) => {
      const spots = line.map((at) => this.spot(at));
      if (spots.some((spot) => !spot)) return false;
      paint.beginPath();
      for (const spot of spots) paint.lineTo(spot!.x, spot!.y);
      return true;
    };
    paint.lineJoin = 'round';
    let [left, right, foot, up] = [Infinity, -Infinity, 0, 0];
    for (const { heart, petals, twig } of blossoms) {
      const middle = this.spot(heart);
      if (!middle || middle.up < 0) continue;
      const shown = this.clear(middle.up + 0.05);
      const reach = this.scale * 0.13;
      if (twig && trace(twig)) {
        paint.globalAlpha = shown * 0.75;
        paint.strokeStyle = petalHues[0]![theme(night)];
        paint.lineWidth = 1.4;
        paint.stroke();
      }
      for (const { tip, outline, document: number } of petals) {
        if (!trace(outline)) continue;
        paint.closePath();
        const written = number !== undefined;
        const bright = written && number === lit;
        const hue = petalHues[written ? hueOf[number]! : 0]![theme(night)];
        const spot = this.spot(tip)!;
        if (written) {
          // As petals are: deepest at the heart.
          const fill = paint.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, reach);
          fill.addColorStop(0, `${hue}${bright ? 'd0' : '96'}`);
          fill.addColorStop(1, `${hue}${bright ? '80' : '2c'}`);
          paint.globalAlpha = shown;
          paint.fillStyle = fill;
          paint.fill();
        }
        paint.globalAlpha = shown * (bright ? 1 : written ? 0.9 : 0.6);
        paint.strokeStyle = hue;
        paint.lineWidth = written ? 1.3 : 1.1;
        paint.setLineDash(written ? [] : [1.5, 4.5]);
        paint.stroke();
        paint.setLineDash([]);
        [left, right] = [Math.min(left, spot.x), Math.max(right, spot.x)];
        [foot, up] = [Math.max(foot, spot.y), Math.max(up, spot.up)];
        if (!written) continue;
        const glow = bright ? 19 : 13;
        paint.globalAlpha = shown;
        paint.drawImage(stamp[hueOf[number]!]!, spot.x - glow, spot.y - glow, glow * 2, glow * 2);
        paint.fillStyle = night ? '#fff' : hue;
        sparkle(paint, spot.x, spot.y, bright ? 12 : 8.5);
      }
      // The heart of the blossom, a little cluster of gold.
      paint.fillStyle = `rgb(${ink.gold})`;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 + 0.3;
        const far = i ? 5 : 0;
        paint.globalAlpha = shown * (i ? 0.8 : 1);
        paint.beginPath();
        const [x, y] = [middle.x + Math.cos(angle) * far, middle.y + Math.sin(angle) * far];
        paint.arc(x, y, i ? 1.1 : 1.7, 0, 7);
        paint.fill();
      }
    }
    if (left > right) return;
    paint.globalAlpha = this.clear(up);
    paint.textAlign = 'center';
    paint.font = `italic 600 ${this.width < 700 ? 14 : 16}px 'Playfair Display', serif`;
    paint.fillStyle = `rgb(${ink.bloom})`;
    paint.fillText('Flos Aliciae', (left + right) / 2, foot + 30);
    paint.globalAlpha = 1;
  }

  private drawName(thing: Thing, ink: Ink) {
    const spot = this.spotOf(thing);
    const name = nameOf(thing);
    if (!spot || !name) return;
    const { paint } = this;
    paint.font = "italic 600 15px 'Playfair Display', serif";
    const wide = paint.measureText(name).width;
    paint.textAlign = 'left';
    paint.fillStyle = `rgb(${ink.name})`;
    const x = spot.x + 14 + wide > this.width - 8 ? spot.x - 14 - wide : spot.x + 14;
    if (thing.kind === 'star') paint.fillText(name, x, spot.y - 8);
  }
  private drawRing(thing: Thing, ink: Ink) {
    const spot = this.spotOf(thing);
    if (!spot || spot.up < 0) return;
    const { paint } = this;
    const radius =
      thing.kind === 'moon' || thing.kind === 'sun' ? 27 : thing.kind === 'shower' ? 22 : 16;
    paint.globalAlpha = this.open(spot.x, spot.y);
    paint.strokeStyle = `rgb(${ink.gold})`;
    paint.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      paint.beginPath();
      paint.arc(spot.x, spot.y, radius, i * 1.5708 + 0.32, i * 1.5708 + 1.25);
      paint.stroke();
    }
    paint.globalAlpha = 1;
  }

  /** The brighter stars twinkle, those near the horizon most, where there is more air before them. */
  twinkle(time: number) {
    const { glimmer, scene } = this;
    if (!scene) return;
    const stamp = this.stamps.get(scene.night)!.stars;
    this.wipe();
    for (const { x, y, up, size, hue, turn } of this.twinkling) {
      const air = 1.4 - up;
      const wave =
        Math.sin(time * (2.1 + (turn % 1.7)) + turn) * 0.6 +
        Math.sin(time * 5.3 + turn * 2.1) * 0.4;
      const light = wave * air * this.clear(up);
      if (light < 0.12) continue;
      const reach = size * 5.4 * (1 + light * 0.5);
      glimmer.globalAlpha = Math.min(1, light * (scene.night ? 0.62 : 0.34));
      glimmer.drawImage(stamp[hue]!, x - reach, y - reach, reach * 2, reach * 2);
    }
  }
  /** Whether a place in the heavens is in the open sky before us, and not behind a note. */
  inSight(at: Vector, note?: DOMRect) {
    const spot = this.spot(at);
    if (!spot || spot.up < 0.12) return false;
    const { x, y } = spot;
    if (note && x > note.left && x < note.right && y > note.top && y < note.bottom) return false;
    return x > 20 && x < this.width - 20 && this.open(x, y) > 0.5;
  }
  /** A shooting star (meteors.ts), lit from one part of its way to another. */
  drawMeteor({ at, bright }: Meteor, tail: number, head: number, light: number) {
    const { glimmer, scene } = this;
    if (!scene) return;
    glimmer.strokeStyle = scene.night ? '#e9f0ff' : '#3f68b8';
    glimmer.lineCap = 'round';
    let from = this.spot(at(tail));
    for (let i = 1; i <= 10; i++) {
      const to = this.spot(at(tail + ((head - tail) * i) / 10));
      if (!from || !to) return;
      glimmer.globalAlpha = light * (i / 10) ** 1.4 * this.open(to.x, to.y);
      glimmer.lineWidth = (1.4 + bright * 1.6) * (0.3 + 0.07 * i);
      glimmer.beginPath();
      glimmer.moveTo(from.x, from.y);
      glimmer.lineTo(to.x, to.y);
      glimmer.stroke();
      from = to;
    }
    if (!from || head === 1) return;
    const reach = (9 + bright * 14) * (scene.night ? 1 : 0.55);
    glimmer.globalAlpha = light * this.open(from.x, from.y);
    glimmer.drawImage(
      this.stamps.get(scene.night)!.stars[1]!,
      from.x - reach,
      from.y - reach,
      reach * 2,
      reach * 2,
    );
  }
  /** Leaves nothing on the upper sheet, on which the stars twinkle and draw their trails. */
  wipe() {
    const { glimmer } = this;
    this.before = undefined;
    glimmer.setTransform(this.dots, 0, 0, this.dots, 0, 0);
    glimmer.globalCompositeOperation = 'source-over';
    glimmer.clearRect(0, 0, this.width, this.height);
  }

  /** While the hours run, the stars leave trails, as on a plate that lies open all night. */
  trail() {
    const { glimmer, scene, before, over } = this;
    this.before = over;
    if (!scene || !before) return;
    glimmer.setTransform(this.dots, 0, 0, this.dots, 0, 0);
    glimmer.globalAlpha = 1;
    glimmer.globalCompositeOperation = 'destination-out';
    glimmer.fillStyle = 'rgba(0, 0, 0, 0.022)';
    glimmer.fillRect(0, 0, this.width, this.height);
    glimmer.globalCompositeOperation = 'source-over';
    for (const { at, magnitude, hue } of stars) {
      // They are sorted by their light.
      if (magnitude > 4) break;
      const to = this.spot(at);
      if (!to || to.up < 0.045 || to.x < -30 || to.x > this.width + 30) continue;
      const from = this.onChart(turned(before, at));
      if (!from || Math.abs(from.x - to.x) > 90) continue;
      glimmer.globalAlpha = this.clear(to.up) * (scene.night ? 0.62 : 0.5);
      glimmer.strokeStyle = hues[hue]![theme(scene.night)];
      glimmer.lineWidth = sizeOf(magnitude) * 0.62;
      glimmer.beginPath();
      glimmer.moveTo(from.x, from.y);
      glimmer.lineTo(to.x, to.y);
      glimmer.stroke();
    }
  }
}

/** A star of four points, as they are all over the site. */
function sparkle(paint: CanvasRenderingContext2D, x: number, y: number, reach: number) {
  paint.beginPath();
  paint.moveTo(x, y - reach);
  for (let i = 1; i <= 4; i++) {
    const angle = (i * Math.PI) / 2 - Math.PI / 2;
    paint.quadraticCurveTo(
      x + Math.cos(angle - Math.PI / 4) * reach * 0.13,
      y + Math.sin(angle - Math.PI / 4) * reach * 0.13,
      x + Math.cos(angle) * reach,
      y + Math.sin(angle) * reach,
    );
  }
  paint.fill();
}
