import { useEffect, useRef, type MouseEvent } from 'react';
import { PaperBoat } from '../components/Paper';
import { sky } from '../config/sky';
import DrawnLine from '../lines/DrawnLine';
import { byHour } from './clock';
import Festival from './Festival';
import Moon from './Moon';
import Rainfall from './Rainfall';
import { Fog, SkyLight } from './Sky';
import './shore.css';

const byNight = byHour({ '--light': 'night' });
const bySun = byHour({ '--way': 'sunWay', '--height': 'sunHeight' });
const byMoon = byHour({ '--way': 'moonWay', '--height': 'moonHeight', '--light': 'night' });

/** A press on the water sends a stone skipping over it. */
async function throwStone({ currentTarget, clientX, clientY }: MouseEvent<HTMLElement>) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { left, top } = currentTarget.getBoundingClientRect();
  const stones = await import('./stones').catch(() => undefined);
  stones?.skipStone(currentTarget, clientX - left, clientY - top);
}

/**
 * The sea that a page comes down to at its end: that of the homepage's picture (scripts/sea.py),
 * with waves that heave, light that glints on the water, and the sun or the moon low over it when
 * the hour has brought it there. The picture is fetched once the reader is near. A paper boat sails
 * in as they reach it, and after dark there is a light on its sail. After an article the words over
 * the sea are a line drawn from the library, to close it with.
 */
export default function Shore({ reading }: { reading: boolean }) {
  const shore = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const place = shore.current;
    if (!place) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        place.dataset.sea = 'near';
        // Shown as soon as it is there: the one for this theme and this width (shore.css).
        const picture = new Image();
        const { backgroundImage } = getComputedStyle(place.querySelector('.sea')!);
        picture.onload = () => void (place.dataset.sea = 'here');
        picture.src = backgroundImage.slice(5, -2);
      },
      { rootMargin: '1200px 0px' },
    );
    watch.observe(place);
    return () => watch.disconnect();
  }, []);

  return (
    <>
      {reading && <DrawnLine place="afterword" />}
      <div className="shore" ref={shore}>
        <span className="sea-view" aria-hidden="true">
          <i className="sea" />
          <i className="sea is-far" />
          <i className="sea is-wave" />
          <i className="sea is-surf" />
          <i className="sea is-glint" />
          <i className="sea is-glint is-second" />
        </span>
        {sky.light && (
          <>
            <SkyLight />
            <i className="shore-town" ref={byNight} aria-hidden="true" />
            <span className="low-sky" aria-hidden="true">
              <span className="low-sun" ref={bySun}>
                <i className="sun" />
                <Moon />
              </span>
              <span className="low-moon" ref={byMoon}>
                <Moon />
              </span>
            </span>
          </>
        )}
        <Fog />
        <Festival place="sea" />
        <Rainfall horizon={297 / 582} />
        <span className="shore-pools" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="water" aria-hidden="true" onClick={(event) => void throwStone(event)} />
        <span className="sea-boat" data-arrive="" ref={byNight} aria-hidden="true">
          <span>
            <PaperBoat className="is-mirrored" />
            <PaperBoat />
            <i />
          </span>
          <svg className="boat-ripples" viewBox="0 0 80 14">
            <path d="M11 4q4.5-3 9 0t9 0 9 0 9 0 9 0 9 0" />
            <path d="M23 9q4-2.4 8 0t8 0 8 0 8 0" />
            <path d="M3 8.4q3.4-2 6.8 0M68 8.6q3.6-2 7.2 0" />
          </svg>
        </span>
        {!reading && (
          <p className="shore-words" data-arrive="">
            <span>Logic in code.</span> <i aria-hidden="true">✧</i> <span>Poetry in life.</span>
          </p>
        )}
      </div>
    </>
  );
}
