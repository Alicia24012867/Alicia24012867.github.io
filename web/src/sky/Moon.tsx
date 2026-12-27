import { useId } from 'react';
import { useNow } from './useSky';
import { litMoon, moonPhase } from './hours';
import surface from './moon.svg?url';

/** The lit edge follows the phase, while the same landscape always faces us. */
export default function Moon() {
  const phase = moonPhase(useNow());
  const id = useId();
  const sun = Math.sin(phase * 2 * Math.PI);
  return (
    <svg className="moon" viewBox="-10 -10 20 20" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-lit`}>
          <path d={litMoon(phase, 10)} />
        </clipPath>
        <radialGradient id={`${id}-light`} cx={0.5 + 0.36 * sun} cy="48%" r="56%">
          <stop stopColor="#fffef5" />
          <stop offset="0.67" stopColor="#fffbed" />
          <stop offset="0.88" stopColor="#f3f1e9" />
          <stop offset="1" stopColor="#d5dded" />
        </radialGradient>
        <filter
          id={`${id}-soft`}
          filterUnits="userSpaceOnUse"
          x="-10"
          y="-10"
          width="20"
          height="20"
        >
          <feGaussianBlur stdDeviation="0.85" />
        </filter>
      </defs>
      <circle r="10" className="moon-shade" />
      <g clipPath={`url(#${id}-lit)`}>
        <circle r="10" fill={`url(#${id}-light)`} />
        <image href={surface} x="-10" y="-10" width="20" height="20" />
        {/* Only the shadow across the face softens. The outer rim stays sharp. */}
        <path
          d={litMoon((phase + 0.5) % 1, 10)}
          fill="#536181"
          opacity={0.72 * Math.abs(sun)}
          filter={`url(#${id}-soft)`}
        />
      </g>
    </svg>
  );
}
