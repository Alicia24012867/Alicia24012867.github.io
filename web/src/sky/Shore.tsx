import { useEffect, useRef } from 'react';
import { sky } from '../config/sky';
import DrawnLine from '../lines/DrawnLine';
import { Fog, SkyLight } from './Sky';
import './shore.css';

/**
 * The sea that a page comes down to at its end: that of the homepage's picture (scripts/sea.py),
 * with waves that heave, in the light of the hour. The picture is fetched once the reader is near.
 * On the homepage it is whole, with the words of the site in its clouds. Other pages have less of
 * its sky, and an article closes with a line drawn from the library above it.
 */
export default function Shore({ whole, reading }: { whole: boolean; reading: boolean }) {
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
      <div className={whole ? 'shore' : 'shore is-low'} ref={shore}>
        <span className="sea-view" aria-hidden="true">
          <i className="sea" />
          <i className="sea is-wave" />
          <i className="sea is-surf" />
        </span>
        {sky.light && <SkyLight />}
        <Fog />
        {whole && (
          <p className="shore-words" data-arrive="">
            <span>Logic in code.</span> <span>Poetry in life.</span>
          </p>
        )}
      </div>
    </>
  );
}
