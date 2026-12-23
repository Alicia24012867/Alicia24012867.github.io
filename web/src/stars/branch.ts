import { towards, unturned, type Matrix, type Vector } from './heavens.ts';

/**
 * The one constellation that is not on any map, Flos Aliciae: five things written make a blossom,
 * a star at the tip of each petal, and the last blossom always has petals still to come.
 */
export interface Petal {
  tip: Vector;
  /** The middle of the petal, for the hand that reaches for it. */
  middle: Vector;
  /** Its outline, from the heart of the blossom round its tip and back. */
  outline: Vector[];
  /** Which of the documents it is, or none for one still to be written. */
  document?: number;
}
export interface Blossom {
  heart: Vector;
  petals: Petal[];
  /** The twig from the blossom it grew out of. */
  twig?: Vector[];
}

const radians = Math.PI / 180;
/** Degrees from the heart of a blossom to the tips of its petals, and between blossoms. */
const reach = 6.4;
const apart = 14.4;

type Point = readonly [along: number, across: number];
/** Points on a curve from `a` to `d` that leaves towards `b` and comes in from `c`. */
const curve = (a: Point, b: Point, c: Point, d: Point, steps: number) =>
  Array.from({ length: steps }, (_, i): Point => {
    const t = i / steps;
    const [p, q, r, s] = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
    return [p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]];
  });
/** The petal of a cherry blossom: slim at the heart, wide further out, with a notch at the tip. */
const petal = (() => {
  const side: Point[] = [
    ...curve([0.15, 0], [0.32, 0.05], [0.42, 0.4], [0.73, 0.4], 15),
    ...curve([0.73, 0.4], [0.9, 0.4], [1.04, 0.24], [1, 0.1], 10),
    [1, 0.1],
  ];
  return [...side, [0.91, 0] as const, ...[...side].reverse().map(([x, y]): Point => [x, -y])];
})();

/** Blossoms for as many `documents`, round a place over the ground, fixed to the heavens there. */
export function growBranch(
  documents: number,
  {
    bearing,
    height,
    over,
    size = 1,
  }: { bearing: number; height: number; over: Matrix; size?: number },
): Blossom[] {
  // Degrees sideways and up on a sheet that touches the sky at the place.
  const place = (x: number, y: number) => {
    const up = height + y * size;
    return unturned(over, towards(bearing + (x * size) / Math.cos(up * radians), up));
  };
  const hearts = Array.from({ length: Math.floor(documents / 5) + 1 }, (_, i) => {
    // As seeds lie in a sunflower: there is always room for one more.
    const angle = 0.5 + i * 2.39996;
    const far = apart * Math.sqrt(i);
    return [far * Math.cos(angle), far * Math.sin(angle) * 0.9] as const;
  });
  return hearts.map(([x, y], i) => {
    const lean = i * 0.7 - 0.12;
    const petals = Array.from({ length: 5 }, (_, p): Petal => {
      const angle = lean + Math.PI / 2 - (p * 2 * Math.PI) / 5;
      const at = (along: number, across: number) =>
        place(
          x + reach * (along * Math.cos(angle) - across * Math.sin(angle)),
          y + reach * (along * Math.sin(angle) + across * Math.cos(angle)),
        );
      const number = i * 5 + p;
      return {
        tip: at(0.95, 0),
        middle: at(0.7, 0),
        outline: petal.map(([along, across]) => at(along, across)),
        ...(number < documents && { document: number }),
      };
    });
    // It grew out of the nearest blossom before it.
    const [from] = hearts
      .slice(0, i)
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
    const twig =
      from &&
      Array.from({ length: 13 }, (_, step) => {
        const way = 0.08 + (step / 12) * 0.84;
        const bend = Math.sin(way * Math.PI) * 1.6;
        const [dx, dy] = [x - from[0], y - from[1]];
        const far = Math.hypot(dx, dy);
        return place(
          from[0] + dx * way - (dy / far) * bend,
          from[1] + dy * way + (dx / far) * bend,
        );
      });
    return { heart: place(x, y), petals, ...(twig && { twig }) };
  });
}
