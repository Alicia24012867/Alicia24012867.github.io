import { useId, type CSSProperties, type ReactNode } from 'react';
import './windows.css';

/** A part's turn in a movement that runs through the picture (windows.css). */
const turn = (step: number) => ({ '--turn': step }) as CSSProperties;

/** A normal curve, as the way over a mountain: its middle, its width and its height. */
function bell(middle: number, width: number, height: number) {
  const foot = 164;
  const above = (x: number) => height * Math.exp(-(((x - middle) / width) ** 2) / 2);
  const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const step = width * 0.75;
  let path = `M-240 ${foot}H${(middle - 4 * step).toFixed(1)}`;
  for (let i = -4; i < 4; i++) {
    const [from, to] = [middle + i * step, middle + (i + 1) * step];
    const falls = (x: number) => (above(x) * (x - middle)) / width ** 2;
    path +=
      `C${point(from + step / 3, foot - above(from) + (falls(from) * step) / 3)} ` +
      `${point(to - step / 3, foot - above(to) - (falls(to) * step) / 3)} ` +
      point(to, foot - above(to));
  }
  return `${path}H600`;
}

const summit = bell(176, 42, 116);
const ranges = [bell(58, 50, 78), bell(296, 56, 92)];

/** The lanes the threads run in, five across the chip and as many cores along each. */
const lanes = [-32, -16, 0, 16, 32];

type Star = [x: number, y: number, size: number];
/** The layers of a network, as stars. */
const left: Star[] = [
  [88, 60, 0.8],
  [108, 99, 1],
  [82, 138, 0.7],
];
const middle: Star[] = [
  [176, 38, 0.75],
  [190, 76, 1.5],
  [168, 112, 0.85],
  [192, 146, 0.65],
];
const right: Star[] = [
  [262, 56, 1],
  [284, 96, 0.75],
  [256, 134, 0.85],
];
/** The ways the signals take through the network: from the left, through the middle, across. */
const signals = [
  [0, 1, 1],
  [2, 1, 0],
  [1, 3, 2],
  [0, 2, 0],
  [2, 0, 1],
];
const way = (...stars: Star[]) => `M${stars.map(([x, y]) => `${x} ${y}`).join(' ')}`;

/** What only glimmers in the sky: a few far stars. */
const far: Star[] = [
  [22, 74, 1.1],
  [50, 112, 0.8],
  [120, 24, 0.9],
  [146, 62, 0.7],
  [330, 58, 1.2],
  [338, 120, 0.9],
  [-60, 60, 1],
  [-120, 110, 0.8],
  [424, 74, 1],
  [476, 30, 0.8],
];

function Window({ words, children }: { words: string; children: ReactNode }) {
  return (
    <div className="topic-art" aria-hidden="true">
      <svg viewBox="0 0 360 200">{children}</svg>
      <span className="art-words">{words}</span>
    </div>
  );
}

/** The drawing of a topic. Each is a window with a sky of its own, resting on clouds. */
export default function InterestArtwork({ kind }: { kind: string }) {
  const id = useId();
  if (kind === 'hpc')
    return (
      <Window words="parallel possibilities">
        <defs>
          <linearGradient id={`${id}in`} gradientUnits="userSpaceOnUse" x1="-190" x2="-46">
            <stop stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <linearGradient id={`${id}out`} gradientUnits="userSpaceOnUse" x1="46" x2="215">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${id}glow`} className="chip-light">
            <stop />
            <stop offset="1" />
          </radialGradient>
        </defs>
        <path
          className="gulls is-far"
          d="M62 118q7-6 11 0q5-6 12-2M96 136q5-4 8 0q4-4 9-1"
          fill="none"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <ellipse cx="180" cy="104" rx="150" ry="78" fill={`url(#${id}glow)`} />
        <g className="is-near">
          {/* Seen from above and aside: the threads run through the chip, a lane to each row of
              its cores. */}
          <g transform="matrix(.866 .5 -.866 .5 180 86)">
            <g className="threads" fill="none" strokeWidth="1.3">
              {lanes.map((lane) => (
                <g key={lane}>
                  <path d={`M-280 ${lane}H-40`} stroke={`url(#${id}in)`} />
                  <path d={`M40 ${lane}H280`} stroke={`url(#${id}out)`} />
                </g>
              ))}
            </g>
            <g className="thread-lights" fill="none">
              {lanes.map((lane, i) => (
                <path key={lane} d={`M-280 ${lane}H280`} pathLength="1" style={turn((i * 3) % 5)} />
              ))}
            </g>
            <g className="chip">
              <rect className="chip-foot" x="-34" y="-34" width="96" height="96" rx="13" />
              <rect className="chip-side" x="-41" y="-41" width="96" height="96" rx="13" />
              <rect className="chip-top" x="-48" y="-48" width="96" height="96" rx="13" />
              <g className="cores">
                {lanes.map((y, row) =>
                  lanes.map((x, column) => (
                    <rect
                      key={`${row}${column}`}
                      className={`core is-${(row * 2 + column * 3) % 4}`}
                      x={x - 5.6}
                      y={y - 5.6}
                      width="11.2"
                      height="11.2"
                      rx="2.6"
                      style={turn(row + column)}
                    />
                  )),
                )}
              </g>
            </g>
          </g>
        </g>
      </Window>
    );
  if (kind === 'science')
    return (
      <Window words="a little closer to understanding">
        <defs>
          {['far', 'near'].map((range) => (
            <linearGradient
              key={range}
              id={`${id}${range}`}
              className={`range-${range}`}
              x2="0"
              y2="1"
            >
              <stop />
              <stop offset="1" />
            </linearGradient>
          ))}
          <linearGradient id={`${id}line`} gradientUnits="userSpaceOnUse" x1="40" x2="312">
            <stop className="line-ends" />
            <stop className="line-middle" offset="0.24" />
            <stop className="line-middle" offset="0.76" />
            <stop className="line-ends" offset="1" />
          </linearGradient>
          <radialGradient id={`${id}sun`}>
            <stop stopColor="#fff6d8" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#ffe9c4" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffd9c0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="far-stars is-far">
          {far.slice(0, 5).map(([x, y, size]) => (
            <circle key={x} cx={x} cy={y * 0.82} r={size} />
          ))}
        </g>
        <g className="ranges is-half-far" strokeWidth="1">
          {ranges.map((range) => (
            <path key={range} d={range} fill={`url(#${id}far)`} />
          ))}
        </g>
        <g className="summit is-near">
          <path className="curve-area" d={summit} fill={`url(#${id}near)`} />
          <path className="curve-axes" d="M176 60V160" strokeDasharray="1.5 6" />
          <path
            className="curve-line"
            d={summit}
            pathLength="1"
            fill="none"
            stroke={`url(#${id}line)`}
            strokeWidth="2"
          />
          {/* It climbs the mountain like a sun, and rests at the top. */}
          <g
            className="curve-point"
            transform="translate(176 48)"
            style={{ '--climb': `path('${summit}')` } as CSSProperties}
          >
            <circle className="curve-sun" r="34" fill={`url(#${id}sun)`} />
            <circle className="curve-ring" r="11" fill="none" />
            <circle className="curve-heart" r="5.5" />
          </g>
        </g>
      </Window>
    );
  return (
    <Window words="connect the dots">
      <defs>
        <radialGradient id={`${id}star`} className="star-light">
          <stop />
          <stop offset="1" />
        </radialGradient>
      </defs>
      <g className="far-stars is-far">
        {far.map(([x, y, size]) => (
          <circle key={x} cx={x} cy={y} r={size} />
        ))}
      </g>
      <g className="is-near">
        <g className="network-lines" fill="none">
          {left.flatMap((from, i) =>
            middle.map((through, j) => (
              <path
                key={`${i}${j}`}
                d={way(from, through, right[i])}
                pathLength="1"
                style={turn(j)}
              />
            )),
          )}
        </g>
        <g className="network-signals" fill="none">
          {signals.map(([from, through, to], i) => (
            <path
              key={i}
              d={way(left[from], middle[through], right[to])}
              pathLength="1"
              style={turn(i)}
            />
          ))}
        </g>
        {[...left, ...middle, ...right].map(([x, y, size], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
            <g className={size > 1.2 ? 'network-star is-lit' : 'network-star'} style={turn(i)}>
              <circle r="19" fill={`url(#${id}star)`} />
              <path d="M0-11C.9-2.6 2.6-.9 11 0 2.6.9.9 2.6 0 11-.9 2.6-2.6.9-11 0-2.6-.9-.9-2.6 0-11Z" />
            </g>
          </g>
        ))}
      </g>
    </Window>
  );
}
