import { sunAngle } from '../sky/hours.ts';

/**
 * Where things stand in the sky over a place. Directions are unit vectors: in the heavens towards
 * the spring point, a quarter turn east of it and the pole; over the ground towards the east, the
 * north and straight up. All of it is right to a fraction of a degree, which is a few pixels here.
 */
export type Vector = readonly [number, number, number];
/** Three rows, which take a direction in the heavens to one over the ground. */
export type Matrix = readonly [Vector, Vector, Vector];
export type Place = { north: number; east: number };

const radians = Math.PI / 180;
const { sin, cos } = Math;
/** Days since noon of 1 January 2000. */
const daysOf = (date: Date) => date.getTime() / 86_400_000 - 10_957.5;

export const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The direction of a right ascension and a declination, in degrees. */
export const direction = (right: number, declination: number): Vector => [
  cos(declination * radians) * cos(right * radians),
  cos(declination * radians) * sin(right * radians),
  sin(declination * radians),
];

/** How the heavens stand over a place: they turn once in 23 hours and 56 minutes. */
export function overhead(date: Date, { north, east }: Place): Matrix {
  const turn = (280.46061837 + 360.98564736629 * daysOf(date) + east) * radians;
  const up = north * radians;
  return [
    [-sin(turn), cos(turn), 0],
    [-sin(up) * cos(turn), -sin(up) * sin(turn), cos(up)],
    [cos(up) * cos(turn), cos(up) * sin(turn), sin(up)],
  ];
}
export const turned = (matrix: Matrix, v: Vector): Vector => [
  dot(matrix[0], v),
  dot(matrix[1], v),
  dot(matrix[2], v),
];
/** The way back: from a direction over the ground to the one in the heavens behind it. */
export const unturned = ([a, b, c]: Matrix, [x, y, z]: Vector): Vector => [
  a[0] * x + b[0] * y + c[0] * z,
  a[1] * x + b[1] * y + c[1] * z,
  a[2] * x + b[2] * y + c[2] * z,
];

/** Degrees above the horizon and round it, from north through east, of a direction over the ground. */
export const heightOf = ([, , up]: Vector) => Math.asin(Math.max(-1, Math.min(1, up))) / radians;
export const bearingOf = ([east, north]: Vector) => (Math.atan2(east, north) / radians + 360) % 360;
/** The direction over the ground at a bearing and a height. */
export const towards = (bearing: number, height: number): Vector => [
  cos(height * radians) * sin(bearing * radians),
  cos(height * radians) * cos(bearing * radians),
  sin(height * radians),
];

/** From the path of the sun, in degrees along it and above it, to the heavens. */
export function fromEcliptic(along: number, above: number): Vector {
  const tilt = 23.436 * radians;
  const [x, y, z] = direction(along, above);
  return [x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)];
}

export const sunPlace = (date: Date) => fromEcliptic(sunAngle(date), 0);

/** The moon, from the Astronomical Almanac's formula of low precision. */
export function moonPlace(date: Date) {
  const t = daysOf(date) / 36_525;
  const wave = (size: number, start: number, speed: number) =>
    size * sin((start + speed * t) * radians);
  return fromEcliptic(
    218.32 +
      481_267.881 * t +
      wave(6.29, 135, 477_198.87) +
      wave(-1.27, 259.3, -413_335.36) +
      wave(0.66, 235.7, 890_534.22) +
      wave(0.21, 269.9, 954_397.74) +
      wave(-0.19, 357.5, 35_999.05) +
      wave(-0.11, 186.5, 966_404.03),
    wave(5.13, 93.3, 483_202.02) +
      wave(0.28, 228.2, 960_400.89) +
      wave(-0.28, 318.3, 6003.15) +
      wave(-0.17, 217.6, -407_332.21),
  );
}

// The orbits of the planets that the eye can see, from E. M. Standish's table for 1800 to 2050: half
// the length, eccentricity, tilt, mean longitude, longitude of the nearest point and of the node,
// each in 2000 and with what a century adds to it.
type Orbit = readonly (readonly [number, number])[];
const earth: Orbit = [
  [1.00000261, 0.00000562],
  [0.01671123, -0.00004392],
  [-0.00001531, -0.01294668],
  [100.46457166, 35_999.37244981],
  [102.93768193, 0.32327364],
  [0, 0],
];
const orbits = {
  Mercury: [
    [0.38709927, 0.00000037],
    [0.20563593, 0.00001906],
    [7.00497902, -0.00594749],
    [252.2503235, 149_472.67411175],
    [77.45779628, 0.16047689],
    [48.33076593, -0.12534081],
  ],
  Venus: [
    [0.72333566, 0.0000039],
    [0.00677672, -0.00004107],
    [3.39467605, -0.0007889],
    [181.9790995, 58_517.81538729],
    [131.60246718, 0.00268329],
    [76.67984255, -0.27769418],
  ],
  Mars: [
    [1.52371034, 0.00001847],
    [0.0933941, 0.00007882],
    [1.84969142, -0.00813131],
    [-4.55343205, 19_140.30268499],
    [-23.94362959, 0.44441088],
    [49.55953891, -0.29257343],
  ],
  Jupiter: [
    [5.202887, -0.00011607],
    [0.04838624, -0.00013253],
    [1.30439695, -0.00183714],
    [34.39644051, 3034.74612775],
    [14.72847983, 0.21252668],
    [100.47390909, 0.20469106],
  ],
  Saturn: [
    [9.53667594, -0.0012506],
    [0.05386179, -0.00050991],
    [2.48599187, 0.00193609],
    [49.95424423, 1222.49362201],
    [92.59887831, -0.41897216],
    [113.66242448, -0.28867794],
  ],
} as const satisfies Record<string, Orbit>;
export type Planet = keyof typeof orbits;
export const planets = Object.keys(orbits) as Planet[];

/** Where on its orbit something is, seen from the sun, in the measure of the earth's distance. */
function fromSun(orbit: Orbit, t: number): Vector {
  const [size, bend, tilt, longitude, nearest, node] = orbit.map(([at, by]) => at + by * t) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const mean = (longitude - nearest) * radians;
  let anomaly = mean;
  for (let i = 0; i < 6; i++) anomaly = mean + bend * sin(anomaly);
  const x = size * (cos(anomaly) - bend);
  const y = size * Math.sqrt(1 - bend * bend) * sin(anomaly);
  const w = (nearest - node) * radians;
  const [along, across] = [x * cos(w) - y * sin(w), x * sin(w) + y * cos(w)];
  const [n, i] = [node * radians, tilt * radians];
  return [
    along * cos(n) - across * sin(n) * cos(i),
    along * sin(n) + across * cos(n) * cos(i),
    across * sin(i),
  ];
}

/** A planet seen from the earth: which way, and how far away in the measure of the sun's distance. */
export function planetPlace(planet: Planet, date: Date) {
  const t = daysOf(date) / 36_525;
  const there = fromSun(orbits[planet], t);
  const here = fromSun(earth, t);
  const [x, y, z] = [there[0] - here[0], there[1] - here[1], there[2] - here[2]];
  // The spring point has moved on since the table's year.
  const along = Math.atan2(y, x) / radians + 1.397 * t;
  const above = Math.atan2(z, Math.hypot(x, y)) / radians;
  return { at: fromEcliptic(along, above), away: Math.hypot(x, y, z) };
}

/** A step of the straight way over the sky from one place to another. */
export function stepTowards(from: Vector, to: Vector): Vector {
  const [x, y, z] = [0, 1, 2].map((i) => from[i]! + (to[i]! - from[i]!) * 0.02) as [
    number,
    number,
    number,
  ];
  const far = Math.hypot(x, y, z);
  return [x / far, y / far, z / far];
}

/** Which way over the ground a place in the heavens is seen. */
export const seenFrom = (over: Place, date: Date, at: Vector) => turned(overhead(date, over), at);
/** The moon is so near that it is seen lower over the ground than from the middle of the earth. */
export function lowered([east, north, up]: Vector): Vector {
  const lower = up - 1 / 60.3;
  const far = Math.hypot(east, north, lower);
  return [east / far, north / far, lower / far];
}
