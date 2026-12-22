import { useId, type CSSProperties } from 'react';

/** A part's turn in a movement that runs through the picture (home.css). */
const turn = (step: number) => ({ '--turn': step }) as CSSProperties;

const curve = 'M10 125C70 125 89 125 119 67S164 5 194 65s49 60 116 60';

const left = [43, 78, 113];
const middle = [30, 63, 96, 129];
/** The ways the signals take through the network: from the left, through the middle, across. */
const signals = [
  [0, 1],
  [2, 1],
  [1, 3],
  [0, 2],
  [2, 0],
];

export default function InterestArtwork({ kind }: { kind: string }) {
  const shade = useId();
  if (kind === 'hpc')
    return (
      <div className="compute-art" aria-hidden="true">
        <div className="chip-grid">
          {Array.from({ length: 25 }, (_, i) => (
            <i key={i} style={turn((i % 5) + Math.floor(i / 5))} />
          ))}
        </div>
        <span className="art-formula">parallel possibilities</span>
        <span className="art-cross">+</span>
      </div>
    );
  if (kind === 'science')
    return (
      <div className="science-art" aria-hidden="true">
        <svg viewBox="0 0 320 150">
          <defs>
            <linearGradient id={shade} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#65afec" stopOpacity=".4" />
              <stop offset="100%" stopColor="#65afec" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="curve-area" d={`${curve}v15H10Z`} fill={`url(#${shade})`} />
          <path
            d="M20 126h285M160 20v120"
            stroke="#81aad0"
            strokeOpacity=".4"
            strokeDasharray="3 5"
          />
          <path
            className="curve-line"
            d={curve}
            pathLength="1"
            fill="none"
            stroke="#5399d9"
            strokeWidth="2"
          />
          {/* It rides along the curve, and rests at the top. */}
          <g className="curve-point" transform="translate(157 22)">
            <circle className="curve-ring" r="10" fill="none" stroke="#549ce0" />
            <circle r="5" fill="#549ce0" />
          </g>
        </svg>
        <span className="art-formula">a little closer to understanding</span>
      </div>
    );
  return (
    <div className="network-art" aria-hidden="true">
      <svg viewBox="0 0 320 155">
        <g className="network-lines" fill="none" stroke="#89b2dc" strokeWidth="1" opacity=".55">
          {left.flatMap((y, i) =>
            middle.map((y2, j) => (
              <path
                key={`${i}-${j}`}
                d={`M91 ${y} 160 ${y2} 229 ${y}`}
                pathLength="1"
                style={turn(j)}
              />
            )),
          )}
          {middle.map((y, i) => (
            <path key={i} d={`M160 ${y} 229 78`} pathLength="1" style={turn(i + 2)} />
          ))}
        </g>
        <g className="network-signals" fill="none">
          {signals.map(([from, through], i) => (
            <path
              key={i}
              d={`M91 ${left[from]} 160 ${middle[through]} 229 ${left[from]}`}
              pathLength="1"
              style={turn(i)}
            />
          ))}
        </g>
        {left.map((y, i) => (
          <circle key={`a-${i}`} cx="91" cy={y} r="7" style={turn(i)} />
        ))}
        {middle.map((y, i) => (
          <circle
            key={`b-${i}`}
            className={i === 1 ? 'is-lit' : 'is-inner'}
            cx="160"
            cy={y}
            r="8"
            style={turn(i + 2)}
          />
        ))}
        {left.map((y, i) => (
          <circle key={`c-${i}`} cx="229" cy={y} r="7" style={turn(i + 5)} />
        ))}
      </svg>
      <span className="art-formula">connect the dots</span>
    </div>
  );
}
