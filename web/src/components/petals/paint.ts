import type { Petal } from './flight';

/**
 * Draws petals. Each is a small cupped leaf of two halves that meet along its middle, turned in
 * space and seen from straight above the page, so that it narrows, folds and shows its paler
 * back as it rolls over. Each half is lit by how it faces the sun, up on the left.
 */

/** How far a petal bows up from its base to its tip, as a part of its length. */
const bow = 0.3;
type Spot = { x: number; y: number; lift: number };
const spots = (...pairs: [number, number][]): Spot[] =>
  pairs.map(([x, y]) => ({ x, y, lift: bow * (0.5 - y) ** 2 }));

// The right-hand edge of a petal one unit long, from its base round to the middle of its tip,
// as Bézier curves: a cherry's, with the notch, and a plum's, which is round.
const outlines = [
  spots(
    [0, 0.5],
    [0.17, 0.41],
    [0.42, 0.13],
    [0.39, -0.17],
    [0.36, -0.4],
    [0.18, -0.53],
    [0.075, -0.49],
    [0.035, -0.47],
    [0.012, -0.43],
    [0, -0.385],
  ),
  spots([0, 0.5], [0.2, 0.42], [0.45, 0.16], [0.43, -0.1], [0.41, -0.36], [0.2, -0.5], [0, -0.5]),
];
/** Where a half is widest, which with its two ends tells how the half faces. */
const widest = { x: 0.4, y: -0.14 };
/** How far from the middle its veins run, on either half. */
const veins = [0.07, 0.17];
const veinCurves = veins.map((way) => ({
  a: { x: way * 0.15, y: 0.42, lift: bow * (0.5 - 0.42) ** 2 },
  b: { x: way, y: 0.16, lift: bow * (0.5 - 0.16) ** 2 },
  c: { x: way * 1.25, y: way * 0.3 - 0.16, lift: bow * (0.5 - (way * 0.3 - 0.16)) ** 2 },
}));

type Colour = [number, number, number];
const colourOf = (hex: string): Colour => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const white: Colour = [255, 255, 255];
/** What a petal's shaded side leans towards, by day and by night. */
const dusk: Record<'day' | 'night', Colour> = { day: [186, 116, 190], night: [84, 74, 150] };
const mix = (from: Colour, to: Colour, by: number) =>
  from.map((value, index) => value + (to[index] - value) * by) as Colour;
const ink = (colour: Colour, alpha = 1) => `rgb(${colour.map(Math.round).join(' ')} / ${alpha})`;

/**
 * Everything a petal of one colour is painted with, mixed once: dozens of petals are drawn sixty
 * times a second, and whatever were made anew for each would soon weigh on a phone.
 */
export type Dye = {
  hex: string;
  edge: string;
  vein: string;
  /** A soft round light about it, at night. */
  glow?: HTMLCanvasElement;
  /** The colours along its front and its back for each step of light, mixed as they are met. */
  shades: CanvasGradient[];
  dusk: Colour;
};
export function dyeOf(hex: string, night: boolean): Dye {
  const colour = colourOf(hex);
  return {
    hex,
    edge: ink(mix(colour, white, 0.1), 0.55),
    vein: ink(colour, 0.42),
    glow: night ? glowOf(colour) : undefined,
    shades: [],
    dusk: dusk[night ? 'night' : 'day'],
  };
}

function glowOf(colour: Colour) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const pale = mix(colour, white, 0.2);
  const from = context.createRadialGradient(32, 32, 4, 32, 32, 32);
  for (const [at, alpha] of [
    [0, 0.5],
    [0.35, 0.24],
    [0.7, 0.06],
    [1, 0],
  ])
    from.addColorStop(at, ink(pale, alpha));
  context.fillStyle = from;
  context.fillRect(0, 0, 64, 64);
  return canvas;
}

/** The steps from no light to all of it. */
const steps = 20;
/** The colours along one side of a petal in a light, from its base at 0 down to its tip at 1. */
function shadeOf(context: CanvasRenderingContext2D, dye: Dye, back: boolean, light: number) {
  const place = light * 2 + (back ? 1 : 0);
  const known = dye.shades[place];
  if (known) return known;
  const colour = colourOf(dye.hex);
  // Around the light a petal lying flat gets, it only keeps its colour.
  const lit = light / steps - 0.7;
  const shade = context.createLinearGradient(0, 0, 0, 1);
  for (const [at, pale] of [
    [0, back ? 0.3 : 0],
    [0.45, back ? 0.55 : 0.36],
    [1, back ? 0.8 : 0.72],
  ]) {
    const part = mix(colour, white, pale);
    shade.addColorStop(
      at,
      ink(lit < 0 ? mix(part, dye.dusk, lit * -0.44) : mix(part, white, lit * 1.5)),
    );
  }
  return (dye.shades[place] = shade);
}

// Towards the sun: to the left, up, and out of the page.
const sun = { x: -0.42, y: -0.55, z: 0.72 };

// The petal in hand: how large and how curled it is, and how its own directions, across, along
// and up from it, lie on the page. There is one at a time, so they are kept here.
let size = 0;
let curl = 0;
export const across = { x: 0, y: 0, z: 0 };
export const along = { x: 0, y: 0, z: 0 };
export const up = { x: 0, y: 0, z: 0 };
/** Takes it as it has rolled, leant up from the page by `lean`, and turned. */
export function turnTo({ roll, angle }: Petal, lean: number) {
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  const cosLean = Math.cos(lean);
  const sinLean = Math.sin(lean);
  const cosTurn = Math.cos(angle);
  const sinTurn = Math.sin(angle);
  across.x = cosRoll * cosTurn + sinRoll * sinLean * sinTurn;
  across.y = cosRoll * sinTurn - sinRoll * sinLean * cosTurn;
  across.z = -sinRoll * cosLean;
  along.x = -cosLean * sinTurn;
  along.y = cosLean * cosTurn;
  along.z = -sinLean;
  up.x = sinRoll * cosTurn - cosRoll * sinLean * sinTurn;
  up.y = sinRoll * sinTurn + cosRoll * sinLean * cosTurn;
  up.z = cosRoll * cosLean;
}
const height = (x: number, y: number) => Math.max(0, x) * curl + bow * (0.5 - y) ** 2;
/** Where a spot on its left or right half, -1 or 1, falls on the page, from its middle. */
const placeX = (x: number, y: number, side: number) =>
  size * (side * x * across.x + y * along.x + height(x, y) * up.x);
const placeY = (x: number, y: number, side: number) =>
  size * (side * x * across.y + y * along.y + height(x, y) * up.y);

/**
 * Draws one petal, leaning up from the page by `lean`: at a quarter turn its tip points out at the
 * reader.
 */
export function drawPetal(
  context: CanvasRenderingContext2D,
  petal: Petal,
  dye: Dye,
  scale: number,
  alpha: number,
  lean: number,
) {
  if (alpha <= 0) return;
  const left = petal.x * scale;
  const top = petal.y * scale;
  context.setTransform(scale, 0, 0, scale, left, top);

  turnTo(petal, lean);
  size = petal.size;
  curl = petal.curl;

  if (dye.glow) {
    context.globalAlpha = alpha * 0.7;
    context.drawImage(
      dye.glow,
      placeX(0.2, -0.05, 0) - size,
      placeY(0.2, -0.05, 0) - size,
      size * 2,
      size * 2,
    );
  }
  context.globalAlpha = alpha;

  const outline = outlines[petal.shape];
  const tip = outline[outline.length - 1].y;
  const long = 0.5 - tip;
  const rise = height(0, tip);
  const rootX = placeX(0, 0.5, 1);
  const rootY = placeY(0, 0.5, 1);
  const endX = placeX(0, tip, 1);
  const endY = placeY(0, tip, 1);
  // The half nearer the reader is drawn second, over a sliver of the other, so that no seam
  // shows between them.
  const nearer = across.z > 0 ? 1 : -1;
  for (let side = -nearer; ; side = nearer) {
    // The way the half faces: square to its middle and to the line from its base to its side.
    const faceX = side * (rise * (0.5 - widest.y) - long * height(widest.x, widest.y));
    const faceY = rise * widest.x;
    const faceZ = long * widest.x;
    const whole = Math.hypot(faceX, faceY, faceZ);
    const facing = (faceX * across.z + faceY * along.z + faceZ * up.z) / whole;
    const back = facing < 0;
    const sunlight =
      ((faceX * across.x + faceY * along.x + faceZ * up.x) / whole) * sun.x +
      ((faceX * across.y + faceY * along.y + faceZ * up.y) / whole) * sun.y +
      facing * sun.z;
    const light = Math.round(Math.max(0, back ? -sunlight : sunlight) * steps);

    context.beginPath();
    context.moveTo(rootX, rootY);
    for (let index = 1; index < outline.length; index += 3) {
      const from = outline[index]!;
      const by = outline[index + 1]!;
      const to = outline[index + 2]!;
      const fh = from.x * curl + from.lift;
      const bh = by.x * curl + by.lift;
      const th = to.x * curl + to.lift;
      context.bezierCurveTo(
        size * (side * from.x * across.x + from.y * along.x + fh * up.x),
        size * (side * from.x * across.y + from.y * along.y + fh * up.y),
        size * (side * by.x * across.x + by.y * along.x + bh * up.x),
        size * (side * by.x * across.y + by.y * along.y + bh * up.y),
        size * (side * to.x * across.x + to.y * along.x + th * up.x),
        size * (side * to.x * across.y + to.y * along.y + th * up.y),
      );
    }
    context.strokeStyle = dye.edge;
    context.lineWidth = 0.7;
    context.stroke();
    // Back down the middle.
    const over = side === nearer ? 0 : -0.035;
    const mid1Y = tip + long / 3;
    const mid2Y = 0.5 - long / 3;
    const mid1H = bow * (0.5 - mid1Y) ** 2;
    const mid2H = bow * (0.5 - mid2Y) ** 2;
    context.bezierCurveTo(
      size * (side * over * across.x + mid1Y * along.x + mid1H * up.x),
      size * (side * over * across.y + mid1Y * along.y + mid1H * up.y),
      size * (side * over * across.x + mid2Y * along.x + mid2H * up.x),
      size * (side * over * across.y + mid2Y * along.y + mid2H * up.y),
      rootX,
      rootY,
    );
    // The colours lie along a line one unit long, laid here from its base to its tip.
    const runX = (endX - rootX) * scale;
    const runY = (endY - rootY + 0.01) * scale;
    context.setTransform(runY, -runX, runX, runY, left + rootX * scale, top + rootY * scale);
    context.fillStyle = shadeOf(context, dye, back, light);
    context.fill();
    context.setTransform(scale, 0, 0, scale, left, top);
    if (!back && size >= 14 && facing >= 0.3) {
      context.beginPath();
      for (const { a, b, c } of veinCurves) {
        const ah = a.x * curl + a.lift;
        const bh = b.x * curl + b.lift;
        const ch = c.x * curl + c.lift;
        context.moveTo(
          size * (side * a.x * across.x + a.y * along.x + ah * up.x),
          size * (side * a.x * across.y + a.y * along.y + ah * up.y),
        );
        context.quadraticCurveTo(
          size * (side * b.x * across.x + b.y * along.x + bh * up.x),
          size * (side * b.x * across.y + b.y * along.y + bh * up.y),
          size * (side * c.x * across.x + c.y * along.x + ch * up.x),
          size * (side * c.x * across.y + c.y * along.y + ch * up.y),
        );
      }
      context.strokeStyle = dye.vein;
      context.lineWidth = 0.35;
      context.stroke();
    }
    if (side === nearer) return;
  }
}

/** Cached offscreen sprites for four-pointed stars and round star dots, keyed by colour. */
const sparkles = new Map<string, HTMLCanvasElement>();
const dots = new Map<string, HTMLCanvasElement>();

/** A four-pointed star painted once onto a small sheet (radius 14 inside 32x32). */
export function sparkleOf(colour: string) {
  let sheet = sparkles.get(colour);
  if (sheet) return sheet;
  sheet = document.createElement('canvas');
  sheet.width = sheet.height = 32;
  const paint = sheet.getContext('2d')!;
  paint.setTransform(14, 0, 0, 14, 16, 16);
  paint.fillStyle = colour;
  paint.beginPath();
  paint.moveTo(0, -1);
  paint.quadraticCurveTo(0.12, -0.12, 1, 0);
  paint.quadraticCurveTo(0.12, 0.12, 0, 1);
  paint.quadraticCurveTo(-0.12, 0.12, -1, 0);
  paint.quadraticCurveTo(-0.12, -0.12, 0, -1);
  paint.fill();
  sparkles.set(colour, sheet);
  return sheet;
}

/** A round star dot painted once onto a small sheet (radius 3 inside 12x12). */
export function dotOf(colour: string) {
  let sheet = dots.get(colour);
  if (sheet) return sheet;
  sheet = document.createElement('canvas');
  sheet.width = sheet.height = 12;
  const paint = sheet.getContext('2d')!;
  paint.fillStyle = colour;
  paint.beginPath();
  paint.arc(6, 6, 3, 0, Math.PI * 2);
  paint.fill();
  dots.set(colour, sheet);
  return sheet;
}

/** The site's four-pointed star, `size` from its middle to its points. */
export function drawSparkle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colour: string,
  scale: number,
  alpha: number,
) {
  const span = size * (16 / 14);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = alpha;
  context.drawImage(sparkleOf(colour), x - span, y - span, span * 2, span * 2);
}
