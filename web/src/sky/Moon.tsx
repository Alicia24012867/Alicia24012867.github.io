import { useId } from 'react';
import { useNow } from './clock';
import { litMoon, moonPhase } from './hours';

/** The dark seas on its face, each a few pale rounds that run into one another. */
const seas = [
  [-3.9, -3.4, 2.7],
  [-2.9, -2.5, 1.8],
  [-0.9, -4.8, 1.8],
  [2.2, -4, 1.9],
  [3.3, -2.3, 1.5],
  [5.4, -3.1, 1.1],
  [-5.6, 0.6, 2.3],
  [-4, 1.6, 1.9],
  [-1.7, 0.4, 1.3],
  [-2.6, 4.4, 1.5],
  [1.9, 5.7, 0.7],
];

/** The moon as it is tonight: the part the sun lights, and the rest of it faintly. */
export default function Moon() {
  const phase = moonPhase(useNow());
  const lit = useId();
  return (
    <svg className="moon" viewBox="-10 -10 20 20" aria-hidden="true">
      <circle r="9.6" className="moon-shade" />
      <clipPath id={lit}>
        <path d={litMoon(phase, 10)} />
      </clipPath>
      <g clipPath={`url(#${lit})`}>
        <circle r="10" className="moon-light" />
        {seas.map(([x, y, r]) => (
          <circle key={`${x} ${y}`} className="moon-sea" cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}
