import type { CSSProperties, ReactNode } from 'react';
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
  grass: (
    <path d="M20 64C19 54 15.4 46.4 9.4 41.6M20 64C20.6 52 24.4 44.4 30.6 39.4M20 64C20 56 19.4 50 17.4 45" />
  ),
} satisfies Record<string, ReactNode>;

/** From left to right: the plant, its size, and how close it stands to the one before. */
const row: [keyof typeof plants, number, number][] = [
  ['grass', 0.8, 0],
  ['pair', 0.86, -13],
  ['tall', 1, -12],
  ['mist', 0.8, -16],
  ['lavender', 0.94, -17],
  ['bells', 0.92, -15],
  ['grass', 1, -14],
  ['tall', 0.72, -21],
];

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
 * Flowers on the line above the footer, which grow as the reader comes to the end of a page and
 * sway as the breeze goes through them. Who visits them goes by the reader's clock: a butterfly by
 * day, and fireflies from the evening on.
 */
export default function FooterGarden() {
  return (
    <span className="footer-garden" data-arrive="" aria-hidden="true">
      {row.map(([plant, size, gap], place) => (
        <svg
          key={place}
          viewBox="0 0 40 64"
          style={{ '--place': place, '--size': size, '--gap': gap } as CSSProperties}
        >
          {plants[plant]}
        </svg>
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
