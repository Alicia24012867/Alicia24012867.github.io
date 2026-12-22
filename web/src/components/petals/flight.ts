/**
 * How petals move. A petal is a light plate: it swings from side to side as it sinks, tips
 * and rolls over, and goes where the breeze goes. Lengths are CSS pixels, times seconds and
 * angles radians, clockwise from up; nothing here draws.
 */
export type Petal = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** From the base to the tip. */
  size: number;
  /** Where the tip points, and how fast that turns. */
  angle: number;
  spin: number;
  /** How far it has rolled about its own length, and how fast it does. */
  roll: number;
  tumble: number;
  /** How far its two sides bend up towards each other. */
  curl: number;
  /** The swing from side to side: where in it, how quick and how strong. */
  swing: number;
  pace: number;
  reach: number;
  /** The speed it sinks at once nothing else moves it. */
  fall: number;
  /** 1 beside the page; smaller further off, where petals are smaller, paler and slower. */
  depth: number;
  /** Which of the theme's colours and of the two outlines it has. */
  tone: number;
  shape: number;
  age: number;
  life: number;
};

/** A flower opened by a click, with the petals still on it. */
export type Blossom = {
  x: number;
  y: number;
  size: number;
  age: number;
  /** Each petal with its place on the flower and the moment it lets go. */
  petals: { petal: Petal; angle: number; at: number }[];
};

/** What the wind carries in one season or another (config/petals.ts). */
export type Kind = 'petal' | 'maple' | 'ginkgo' | 'seed' | 'crystal' | 'flake';
/**
 * How the others are beside a petal in the sky: their size, how fast they sink, how far they swing
 * and how much they roll over. Snow comes straighter down, and a seed hangs from its parachute and
 * hardly sinks at all.
 */
const ways: Record<Kind, { size: number; fall: number; reach: number; tumble: number }> = {
  petal: { size: 1, fall: 1, reach: 1, tumble: 1 },
  maple: { size: 1.3, fall: 1.1, reach: 1.1, tumble: 0.6 },
  ginkgo: { size: 1.1, fall: 1.05, reach: 1.1, tumble: 0.7 },
  seed: { size: 1.35, fall: 0.2, reach: 0.45, tumble: 0 },
  crystal: { size: 0.85, fall: 0.95, reach: 0.45, tumble: 0.45 },
  flake: { size: 0.36, fall: 1.15, reach: 0.4, tumble: 0 },
};

type Random = () => number;
const circle = Math.PI * 2;
const between = (random: Random, low: number, high: number) => low + random() * (high - low);

/** Seconds a blossom takes to open, and rests open before the first petal goes. */
export const opens = 0.46;
export const rests = 0.14;
/** Seconds between one petal letting go and the next. */
const apart = 0.085;
/** Seconds over which a petal comes into sight, and fades at the end of its life. */
const appears = 0.12;
const fades = 1.3;

/** A petal at a place, with its own way of falling. */
export function loosePetal(x: number, y: number, size: number, random: Random): Petal {
  const side = random() < 0.5 ? -1 : 1;
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    size,
    angle: random() * circle,
    spin: side * between(random, 0.15, 0.65),
    roll: random() * circle,
    tumble: -side * between(random, 1, 2.4),
    curl: between(random, 0.32, 0.6),
    swing: random() * circle,
    pace: between(random, 1.5, 2.4),
    reach: between(random, 24, 50),
    fall: between(random, 44, 72),
    depth: 1,
    tone: 0,
    shape: random() < 0.6 ? 0 : 1,
    age: 0,
    life: between(random, 5, 7.5),
  };
}

/** Five petals around a centre, which will let go in no particular order. */
export function openBlossom(
  x: number,
  y: number,
  size: number,
  tone: number,
  random: Random,
): Blossom {
  const turn = random() * circle;
  const shape = random() < 0.65 ? 0 : 1;
  const order = [0, 1, 2, 3, 4]
    .map((place) => ({ place, rank: random() }))
    .sort((a, b) => a.rank - b.rank);
  return {
    x,
    y,
    size,
    age: 0,
    petals: order.map(({ place }, turnToGo) => ({
      petal: {
        ...loosePetal(x, y, size * between(random, 0.94, 1.06), random),
        tone,
        shape,
        curl: between(random, 0.24, 0.4),
      },
      angle: turn + (place * circle) / 5,
      at: opens + rests + turnToGo * apart + random() * 0.06,
    })),
  };
}

/** Small petals tossed up as the blossom opens. */
export function tossPetals(
  x: number,
  y: number,
  count: number,
  size: number,
  tone: number,
  random: Random,
): Petal[] {
  return Array.from({ length: count }, () => {
    // Upwards, within about 70° either side.
    const way = between(random, -1.2, 1.2);
    const speed = between(random, 90, 200);
    const petal = loosePetal(x, y, size * between(random, 0.5, 0.72), random);
    petal.vx = Math.sin(way) * speed;
    petal.vy = -Math.cos(way) * speed;
    petal.tone = tone;
    petal.life = between(random, 3.4, 5);
    return petal;
  });
}

/** How far a blossom has opened: from 0, a little past 1, and back to 1. */
export function openness(age: number) {
  const t = Math.min(1, Math.max(0, age / opens)) - 1;
  return 1 + 2.3 * t * t * t + 1.3 * t * t;
}

/** How far the petals of a blossom still stand up towards the reader as it opens. */
export const rising = (open: number) => 0.1 + 1.15 * (1 - open);

/** The turn a blossom still has to make as it opens. */
export const unwinding = (age: number) => -0.9 * (1 - Math.min(1, age / (opens * 1.4))) ** 3;

/** Takes the petals whose moment has come off the blossom and into the air. */
export function letGo(blossom: Blossom, random: Random): Petal[] {
  const gone: Petal[] = [];
  blossom.petals = blossom.petals.filter(({ petal, angle, at }) => {
    if (blossom.age < at) return true;
    const push = between(random, 26, 64);
    petal.x = blossom.x + Math.sin(angle) * petal.size * 0.5;
    petal.y = blossom.y - Math.cos(angle) * petal.size * 0.5;
    petal.vx = Math.sin(angle) * push;
    petal.vy = -Math.cos(angle) * push - between(random, 8, 34);
    // It leaves the flower as it was there: lying flat, and in plain sight.
    petal.angle = angle;
    petal.roll = 0;
    petal.age = appears;
    gone.push(petal);
    return false;
  });
  return gone;
}

/** The breeze off the sea, in pixels a second to the right: a slow swell, and now and then a gust. */
export function breeze(time: number) {
  const swell = Math.sin(time * 0.41) * Math.sin(time * 0.23 + 1.7);
  const gust = Math.exp(-((((time % 13) - 5) / 1.3) ** 2));
  return 24 + 12 * swell + 44 * gust;
}

/** Moves a petal on by `dt` seconds in a wind of `wind` pixels a second. */
export function drift(petal: Petal, dt: number, wind: number) {
  petal.age += dt;
  petal.swing += petal.pace * dt;
  const swing = Math.cos(petal.swing);
  // It slides fastest through the middle of a swing, sinking, and hangs a moment at each end.
  const vx = wind * petal.depth + swing * petal.reach;
  const vy = petal.fall * (0.5 + 0.7 * swing * swing);
  const settled = 1 - Math.exp(-dt / 0.42);
  petal.vx += (vx - petal.vx) * settled;
  petal.vy += (vy - petal.vy) * settled;
  petal.x += petal.vx * dt;
  petal.y += petal.vy * dt;
  // The tip leads into the swing, and it rolls over faster as it slides.
  petal.angle += (petal.spin + swing * petal.pace * 0.45) * dt;
  petal.roll += petal.tumble * (0.45 + 0.8 * Math.abs(swing)) * dt;
}

/** How far a petal in the air tips up towards the reader, or away: it nods as it rolls. */
export const nod = ({ roll }: Petal) => 0.1 + 0.6 * Math.sin(roll * 0.7);

/** The air a moving pointer drags along: how it pushes a petal near it in `dt` seconds. */
export function draught(
  petal: Petal,
  pointer: { x: number; y: number; vx: number; vy: number },
  dt: number,
) {
  const dx = petal.x - pointer.x;
  const dy = petal.y - pointer.y;
  const near = 1 - Math.hypot(dx, dy) / 150;
  if (near <= 0) return;
  const strength = near * near * 3.4 * dt;
  petal.vx = limit(petal.vx + pointer.vx * strength, 300);
  petal.vy = limit(petal.vy + pointer.vy * strength, 260);
}
const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** How plainly a petal shows, from 0 to 1, fading in and, at the end of its life, out. */
export const presence = ({ age, life }: Petal, fadeIn = appears) =>
  Math.min(1, age / fadeIn, Math.max(0, (life - age) / fades));

/**
 * A petal for a sky of this size, or what else the season has, riding the breeze across it:
 * anywhere in it to begin with, and after that from upwind or above, as often from each as the wind
 * would bring them.
 */
export function skyPetal(
  width: number,
  height: number,
  random: Random,
  anywhere: boolean,
  kind: Kind = 'petal',
): Petal {
  // Most are far off; a few pass close by.
  const depth = 0.55 + 1.05 * random() ** 2.2;
  const way = ways[kind];
  const size = 17 * way.size * depth * Math.min(1, 0.72 + width / 4500);
  const petal = loosePetal(0, 0, size, random);
  petal.depth = depth;
  petal.fall = between(random, 15, 30) * way.fall * depth;
  petal.reach *= 0.55 * way.reach * depth;
  petal.tumble *= way.tumble;
  if (!way.tumble) petal.roll = 0;
  // A seed hangs upright.
  if (kind === 'seed') [petal.angle, petal.spin] = [between(random, -0.2, 0.3), 0];
  petal.life = Infinity;
  if (anywhere) {
    petal.x = random() * width;
    petal.y = random() * height;
    return petal;
  }
  const upwind = height * 30 * depth;
  const above = width * petal.fall;
  if (random() * (upwind + above) < upwind) {
    petal.x = -petal.size;
    petal.y = random() * height * 0.85;
  } else {
    petal.x = random() * width * 0.9;
    petal.y = -petal.size;
  }
  petal.vx = 24 * depth;
  petal.vy = petal.fall;
  return petal;
}

/** Whether a petal has left a sky of this size, and will not come back. */
export const leftSky = ({ x, y, size }: Petal, width: number, height: number) =>
  x > width + size || y > height + size || x < -width * 0.2 || y < -height * 0.4;

/** Petals a sky of this size holds, when a wide home page holds `most`. */
export const skyCount = (most: number, width: number) =>
  Math.round(most * Math.min(1.2, Math.max(0.35, width / 1440)));

/** A faint star, placed by parts of the sky's width and height, that twinkles in its own time. */
export type Star = { x: number; y: number; size: number; pace: number; phase: number };

/** Stars for the upper left of a sky, where no picture or drawing is in their way. */
export const starsFor = (count: number, random: Random): Star[] =>
  Array.from({ length: count }, () => ({
    x: random() * 0.62,
    y: random() ** 1.5 * 0.6,
    size: between(random, 0.5, 1.1),
    pace: between(random, 0.5, 1.4),
    phase: random() * circle,
  }));

/** How brightly a star shines at a time, from a glimmer to 1. */
export const twinkle = ({ pace, phase }: Star, time: number) =>
  0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * pace + phase)) ** 2;
