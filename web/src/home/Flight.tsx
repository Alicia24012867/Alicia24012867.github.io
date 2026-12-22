import { useEffect, useRef } from 'react';
import { afterLoad } from '../afterLoad';
import { PaperPlane } from '../components/Paper';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { Way } from './flights';
import './flight.css';

/**
 * A paper plane that crosses the space between two sections as the reader goes by, and draws its way
 * behind it. The last one comes down on the letter. One more is lost, on the missing page.
 */
export default function Flight({ way }: { way: Way }) {
  const flight = useRef<HTMLDivElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const over = flight.current!;
    return afterLoad(
      () => import('./flights'),
      ({ fly }) => fly(over, way, calm),
    );
  }, [way, calm]);
  return (
    <div className={`flight is-${way}`} ref={flight} aria-hidden="true">
      <svg className="flight-trail">
        <defs>
          <linearGradient id={`trail-${way}`} gradientUnits="userSpaceOnUse">
            <stop stopOpacity="0.1" />
            <stop offset="1" />
          </linearGradient>
        </defs>
        <path fill="none" stroke={`url(#trail-${way})`} />
      </svg>
      <span className="paper-plane">
        <PaperPlane />
      </span>
    </div>
  );
}
