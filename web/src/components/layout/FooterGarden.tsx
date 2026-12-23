import { useState, type CSSProperties, type ReactNode } from 'react';
import Dew from '../../sky/Dew';
import { hasTree, wished } from '../../sky/festivals';
import './footer-garden.css';

const round = [0, 72, 144, 216, 288];

/** A five-petal flower like the ones a click opens, drawn in line. */
function Bloom({
  x,
  y,
  size = 1,
  turn,
  tint,
}: {
  x: number;
  y: number;
  size?: number;
  turn: number;
  tint: 'rose' | 'sky';
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      {round.map((way) => (
        <path
          key={way}
          className={`is-${tint}`}
          d="M0 0C-4.6-2.2-6-8-2.2-11.2C-1.3-11-.5-10.3 0-9.5C.5-10.3 1.3-11 2.2-11.2C6-8 4.6-2.2 0 0Z"
          transform={`rotate(${way})`}
        />
      ))}
      <path d={round.map((way) => `M0 0L${spoke(way + 36)}`).join('')} />
      <circle className="flower-heart" r="1.1" />
      <Dew x={1} y={-7} size={0.86} />
    </g>
  );
}
/** The end of a stamen, in the middle between two petals. */
const spoke = (way: number) => {
  const angle = (way * Math.PI) / 180;
  return `${(Math.sin(angle) * 3.2).toFixed(2)} ${(-Math.cos(angle) * 3.2).toFixed(2)}`;
};

/** An ear of lavender: pairs of small buds up the stem. */
const ears = [
  [15, 0, 0.8],
  ...[20, 26, 32, 38.6].flatMap((y, pair) =>
    [-1, 1].map((side) => [y, side * (34 + pair * 5), 0.9 + pair * 0.06]),
  ),
];

/** Each plant on a sheet of 40 by 64, its foot in the middle of the lower edge. */
const plants = {
  tall: (
    <>
      <path d="M20 64C20.5 52 16.5 42 18.6 25" />
      <path className="is-leaf" d="M18.7 50C13.5 50.4 9.6 47.4 8 43C13 42.6 17 45 18.7 50Z" />
      <path className="is-leaf" d="M17.9 40C22 40 26 37 27.4 33C22.8 32.8 19.2 35.4 17.9 40Z" />
      <Bloom x={18.6} y={21} turn={-10} tint="rose" />
    </>
  ),
  pair: (
    <>
      <path d="M20 64C19.6 54 20.6 46 24.5 38M20 55C18.6 50 16 47 13 45" />
      <path className="is-leaf" d="M20.2 58C24 58.4 27.6 56.4 29.4 53C25.4 52.2 21.8 54 20.2 58Z" />
      <Bloom x={25.6} y={34} size={0.74} turn={14} tint="sky" />
      <Bloom x={12} y={42} size={0.56} turn={-24} tint="sky" />
    </>
  ),
  lavender: (
    <>
      <path d="M20 64C20 50 21.5 38 20.6 15" />
      <path className="is-leaf" d="M20.2 57C16 55 13.6 50 14 45C17.6 47.6 20 52 20.2 57Z" />
      {ears.map(([y, way, size]) => (
        <ellipse
          key={`${y} ${way}`}
          className="is-lilac"
          cy="-2.6"
          rx="1.7"
          ry="2.9"
          transform={`translate(20.9 ${y}) rotate(${way}) scale(${size})`}
        />
      ))}
    </>
  ),
  bells: (
    <>
      <path d="M20 64C19.6 48 20 36 26 28.5C28.6 25.4 32.6 25.6 33.4 28.8M21 41.5C18.6 37 14.6 36.4 13 39.4" />
      <path className="is-leaf" d="M19.9 60C14.6 57 11.6 50 12.4 43.4C17 47 20 53 19.9 60Z" />
      {['translate(33.4 28.8)', 'translate(13 39.4) scale(.86)'].map((place) => (
        <path
          key={place}
          className="is-sky"
          d="M0 0C-3.8 1-4.6 5.2-5 9.2L-2.5 7.8L0 9.8L2.5 7.8L5 9.2C4.6 5.2 3.8 1 0 0Z"
          transform={place}
        />
      ))}
    </>
  ),
  mist: (
    <>
      <path d="M20 64C20.4 54 19 48 19.4 34M19.6 50C16 45 12 42.4 8.6 41M19.4 44C23.6 39.6 28 37.6 32 37M19.4 40C17.6 35 14.8 32 12 30M19.4 40C20.4 35 23 31 26 28.6M28 37.9C28.4 35.6 29.6 33.4 31 32" />
      {[
        [8.6, 41, 2.1],
        [32, 37, 1.7],
        [12, 30, 2.1],
        [26, 28.6, 1.7],
        [31, 32, 2.1],
        [14, 37.6, 1.7],
        [19.4, 33, 2.1],
      ].map(([x, y, r]) => (
        <circle key={`${x} ${y}`} className="is-sky" cx={x} cy={y} r={r} />
      ))}
    </>
  ),
  fir: (
    <>
      <path d="M20 64V56" />
      <path
        className="is-fir"
        d="M20 10C18 17 15 22 11.4 26C13.6 26.4 15 26.2 16.6 25.6C14.4 32 10.8 37 6.6 41C9.4 41.6 12 41.2 14.2 40.2C11.6 46.6 7.6 52 2.8 56.4C14 59 26 59 37.2 56.4C32.4 52 28.4 46.6 25.8 40.2C28 41.2 30.6 41.6 33.4 41C29.2 37 25.6 32 23.4 25.6C25 26.2 26.4 26.4 28.6 26C25 22 22 17 20 10Z"
      />
      <path d="M13.6 31.6C17 34.4 22.6 34.2 25.6 31M9.6 47.6C15.4 51.4 25 51 30.6 46.6" />
      <path
        className="fir-star"
        d="M20 3.6L21.3 7.5L25.3 7.6L22.1 10L23.2 13.9L20 11.6L16.8 13.9L17.9 10L14.7 7.6L18.7 7.5Z"
      />
    </>
  ),
  grass: (
    <path d="M20 64C19 54 15.4 46.4 9.4 41.6M20 64C20.6 52 24.4 44.4 30.6 39.4M20 64C20 56 19.4 50 17.4 45" />
  ),
} satisfies Record<string, ReactNode>;

/** From left to right: the plant, its size, and how close it stands to the one before. */
type Plant = [keyof typeof plants, number, number];
const row: Plant[] = [
  ['grass', 0.8, 0],
  ['pair', 0.86, -13],
  ['tall', 1, -12],
  ['mist', 0.8, -16],
  ['lavender', 0.94, -17],
  ['bells', 0.92, -15],
  ['grass', 1, -14],
  ['tall', 0.72, -21],
];

/** The lights on the fir, in two sets that glow in turns. Each is a drawing of its own that fades as
 * a whole, since Chrome redraws a drawing for whatever changes in it. */
const firLights = [
  [
    [15.4, 32.6, 'rose'],
    [24.6, 31.8, 'sky'],
    [11.8, 48.8, 'gold'],
    [23.4, 50.6, 'rose'],
  ],
  [
    [20.4, 33.8, 'gold'],
    [17.4, 50.8, 'sky'],
    [28.8, 48, 'gold'],
  ],
] as const;

/** In the days round Christmas a little fir stands among them. */
const rowAtChristmas = row.map((plant, place): Plant => (place === 4 ? ['fir', 1.22, -17] : plant));

/** Where the fireflies hover, from the garden's upper left corner. */
const fireflies = [
  [18, 26],
  [52, 2],
  [84, 30],
  [118, 6],
  [150, 18],
];

/** One side of a butterfly, open to the right: the upper wing and the lower. */
const wings = 'M0 0C1-5 5-8 8-6.6C9.4-4.6 7-.6 0 .6ZM0 .4C5 .4 7.4 2.6 6 5C4.4 7 1 5 0 1.4Z';

/**
 * Flowers on the sand by the sea, which grow as the reader comes to the end of a page and sway as
 * the breeze goes through them. Who visits them goes by the reader's clock: a butterfly by day, and
 * fireflies from the evening on. Round Christmas there is a little fir with lights.
 */
export default function FooterGarden() {
  const [tree] = useState(() => hasTree(new Date()) || wished() === 'tree');
  return (
    <span className="footer-garden" data-arrive="" aria-hidden="true">
      {(tree ? rowAtChristmas : row).map(([plant, size, gap], place) => (
        <span
          key={place}
          className="plant"
          style={{ '--place': place, '--size': size, '--gap': gap } as CSSProperties}
        >
          <svg viewBox="0 0 40 64">{plants[plant]}</svg>
          {plant === 'fir' &&
            firLights.map((lights, set) => (
              <i key={set} className="fir-lights" style={{ '--set': set } as CSSProperties}>
                <svg viewBox="0 0 40 64">
                  {lights.map(([x, y, hue]) => (
                    <circle key={x} className={`is-${hue}-light`} cx={x} cy={y} r="1.9" />
                  ))}
                </svg>
              </i>
            ))}
        </span>
      ))}
      <span className="garden-guests">
        <span className="butterfly">
          <svg viewBox="-10 -9 20 18">
            <path className="butterfly-wings" d={wings} />
            <g transform="scale(-1 1)">
              <path className="butterfly-wings" d={wings} />
            </g>
            <path d="M0-2.4V3.6M0-2.4C-.5-4.6-1.6-6-2.9-6.6M0-2.4C.5-4.6 1.6-6 2.9-6.6" />
          </svg>
        </span>
        {fireflies.map(([x, y], place) => (
          <i
            key={place}
            className="firefly"
            style={{ '--x': x, '--y': y, '--place': place } as CSSProperties}
          />
        ))}
      </span>
    </span>
  );
}
