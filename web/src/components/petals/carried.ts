import type { Kind, Petal } from './flight';
import { across, along, turnTo, up } from './paint';

/**
 * What else the seasons have on the wind besides petals: leaves, the seeds of dandelions and snow.
 * Each look is drawn once, on a small sheet of its own, and that sheet turns in the air.
 */
type Others = Exclude<Kind, 'petal'>;
/** The front of a sheet and its back. Snow is the same from both sides. */
type Look = { front: HTMLCanvasElement; back?: HTMLCanvasElement };

/** How much of the drawing's own lengths a sheet holds: from -0.65 to 0.65. */
const holds = 1.3;
/** Pixels along it: about as many as it is drawn with, so that fine lines stay lines. */
const pixels = () => Math.round(44 * Math.min(2, window.devicePixelRatio || 1));
function sheet(draw: (context: CanvasRenderingContext2D) => void, glow?: string) {
  const canvas = document.createElement('canvas');
  const size = (canvas.width = canvas.height = pixels());
  const context = canvas.getContext('2d')!;
  context.setTransform(size / holds, 0, 0, size / holds, size / 2, size / 2);
  context.lineCap = context.lineJoin = 'round';
  if (glow) [context.shadowColor, context.shadowBlur] = [glow, size / 12];
  draw(context);
  return canvas;
}
const round = (x: number, y: number, way: number, out: number) =>
  [x + Math.sin(way) * out, y - Math.cos(way) * out] as const;

/** A maple's leaf: how far round each lobe points, in turns either way from straight up, and its length. */
const lobes: [number, number][] = [
  [-0.355, 0.27],
  [-0.235, 0.42],
  [-0.115, 0.52],
  [0, 0.58],
  [0.115, 0.52],
  [0.235, 0.42],
  [0.355, 0.27],
];
const maple = new Path2D();
const mapleVeins = new Path2D();
{
  const middle = [0, 0.1] as const;
  maple.moveTo(0, 0.16);
  lobes.forEach(([turn, length], index) => {
    const way = turn * 2 * Math.PI;
    const tip = round(...middle, way, length);
    // Narrow where it leaves the leaf, wider half way out, and pointed.
    maple.quadraticCurveTo(...round(...middle, way - 0.25, length * 0.72), ...tip);
    const next = lobes[index + 1];
    const root = next ? round(...middle, ((turn + next[0]) / 2) * 2 * Math.PI, 0.17) : [0, 0.16];
    maple.quadraticCurveTo(...round(...middle, way + 0.25, length * 0.72), root[0], root[1]);
    mapleVeins.moveTo(...middle);
    mapleVeins.lineTo(...round(...middle, way, length * 0.8));
  });
  mapleVeins.moveTo(0, 0.12);
  mapleVeins.quadraticCurveTo(0.01, 0.36, 0.08, 0.56);
}
/** A ginkgo's: a fan with a notch. */
const ginkgo = new Path2D(
  'M0 .3C-.1 .1-.3-.02-.52-.06C-.52-.24-.36-.4-.2-.42C-.12-.45-.06-.42-.03-.36L0-.2L.03-.36C.06-.42 .12-.45 .2-.42C.36-.4 .52-.24 .52-.06C.3-.02 .1 .1 0 .3Z',
);
const ginkgoVeins = new Path2D(
  'M0 .28C-.08 .06-.24-.1-.42-.16M0 .28C-.05 .02-.14-.18-.24-.32M0 .28C.05 .02 .14-.18 .24-.32M0 .28C.08 .06 .24-.1 .42-.16M0 .28C.01 .4 .04 .5 .1 .58',
);

function leaf(shape: Path2D, veins: Path2D, [base, tips, line]: string[]): Look {
  const side = (veil: number) =>
    sheet((context) => {
      const colour = context.createRadialGradient(0, 0.18, 0.04, 0, 0.18, 0.72);
      colour.addColorStop(0, base);
      colour.addColorStop(1, tips);
      context.fillStyle = colour;
      context.fill(shape);
      context.strokeStyle = line;
      context.globalAlpha = 0.5;
      context.lineWidth = 0.022;
      context.stroke(shape);
      context.globalAlpha = 0.75;
      context.lineWidth = 0.026;
      context.stroke(veins);
      // Its back is paler.
      context.globalCompositeOperation = 'source-atop';
      context.globalAlpha = veil;
      context.fillStyle = '#fff';
      context.fillRect(-1, -1, 2, 2);
    });
  return { front: side(0.06), back: side(0.42) };
}

/** A seed under its parachute, seen from the side. */
function seed(night: boolean): Look {
  const hairs = new Path2D();
  const ends = new Path2D();
  for (let hair = -6; hair <= 6; hair++) {
    const way = hair * 0.235;
    const end = round(0, -0.04, way, 0.44 - Math.abs(hair) * 0.012);
    hairs.moveTo(0, -0.04);
    hairs.quadraticCurveTo(...round(0, -0.04, way * 0.7, 0.2), ...end);
    ends.moveTo(...end);
    ends.arc(end[0], end[1], 0.02, 0, 7);
  }
  hairs.moveTo(0, -0.04);
  hairs.lineTo(0, 0.42);
  const front = sheet(
    (context) => {
      context.strokeStyle = night ? '#8ea6e2' : '#76b0e2';
      context.lineWidth = 0.044;
      context.stroke(hairs);
      context.strokeStyle = context.fillStyle = night ? '#eaf0ff' : '#fff';
      context.lineWidth = 0.02;
      context.stroke(hairs);
      context.fill(ends);
      context.fillStyle = night ? '#c9b9d6' : '#c4a184';
      context.beginPath();
      context.ellipse(0, 0.49, 0.03, 0.08, 0, 0, 7);
      context.fill();
    },
    night ? '#b9ccff' : '#ffffff',
  );
  return { front, back: front };
}

/** A crystal of snow: six arms with twigs, each so far out and so long. */
function crystal(night: boolean, twigs: [number, number][]): Look {
  const arms = new Path2D();
  for (let arm = 0; arm < 6; arm++) {
    const way = (arm * Math.PI) / 3;
    arms.moveTo(0, 0);
    arms.lineTo(...round(0, 0, way, 0.5));
    for (const [out, long] of twigs) {
      const from = round(0, 0, way, out);
      for (const side of [-1, 1]) {
        arms.moveTo(...from);
        arms.lineTo(...round(...from, way + (side * Math.PI) / 3.2, long));
      }
    }
  }
  const front = sheet(
    (context) => {
      context.strokeStyle = night ? '#7f9ae0' : '#6fabe0';
      context.lineWidth = 0.088;
      context.stroke(arms);
      context.strokeStyle = night ? '#f1f5ff' : '#fff';
      context.lineWidth = 0.046;
      context.stroke(arms);
    },
    night ? '#c3d4ff' : undefined,
  );
  return { front, back: front };
}

/** Snow further off: soft and round, and by day a little blue, for where the sky is as white. */
function flake(night: boolean): Look {
  const front = sheet((context) => {
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 0.62);
    for (const [at, colour] of night
      ? ([
          [0, '#fff'],
          [0.3, '#edf2ffd9'],
          [0.62, '#cbd8ff40'],
          [1, '#cbd8ff00'],
        ] as const)
      : ([
          [0, '#eff7ff'],
          [0.35, '#dcecfb'],
          [0.62, '#bddbf69e'],
          [1, '#b2d5f400'],
        ] as const))
      light.addColorStop(at, colour);
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
  });
  return { front, back: front };
}

/** The colours of the leaves: at the stalk, at the tips, and of their veins. */
const leaves = {
  day: {
    maple: [
      ['#ec7f77', '#f7b193', '#c95f63'],
      ['#f09a63', '#f9cd9b', '#cf7440'],
    ],
    ginkgo: [
      ['#efbe55', '#fbe6a6', '#cb9430'],
      ['#e9cb6b', '#fdf0c0', '#bfa038'],
    ],
  },
  night: {
    maple: [
      ['#c0759f', '#e3a9bd', '#8f4f7d'],
      ['#c98a86', '#ecc2ab', '#96605f'],
    ],
    ginkgo: [
      ['#c9a56f', '#ecd9ae', '#94744b'],
      ['#bba877', '#e8e0bd', '#8a7a4f'],
    ],
  },
};

const looks: Partial<Record<`${Others} ${'day' | 'night'}`, Look[]>> = {};
const draw: Record<Others, (night: boolean) => Look[]> = {
  maple: (night) =>
    leaves[night ? 'night' : 'day'].maple.map((colours) => leaf(maple, mapleVeins, colours)),
  ginkgo: (night) =>
    leaves[night ? 'night' : 'day'].ginkgo.map((colours) => leaf(ginkgo, ginkgoVeins, colours)),
  seed: (night) => [seed(night)],
  crystal: (night) => [
    crystal(night, [[0.28, 0.19]]),
    crystal(night, [
      [0.2, 0.13],
      [0.34, 0.13],
    ]),
  ],
  flake: (night) => [flake(night)],
};
/** How each of them looks in a theme, drawn as it is first met. */
export const looksOf = (kind: Others, night: boolean) =>
  (looks[`${kind} ${night ? 'night' : 'day'}`] ??= draw[kind](night));

/** Draws one of them, leaning up from the page by `lean`. */
export function drawCarried(
  context: CanvasRenderingContext2D,
  thing: Petal,
  look: Look,
  scale: number,
  alpha: number,
  lean: number,
) {
  if (alpha <= 0) return;
  turnTo(thing, lean);
  const long = thing.size * scale;
  context.globalAlpha = alpha;
  // They are drawn far smaller than their sheets.
  context.imageSmoothingQuality = 'high';
  context.setTransform(
    across.x * long,
    across.y * long,
    along.x * long,
    along.y * long,
    thing.x * scale,
    thing.y * scale,
  );
  const side = up.z < 0 ? (look.back ?? look.front) : look.front;
  context.drawImage(side, -holds / 2, -holds / 2, holds, holds);
}
