import { useEffect, useRef } from 'react';
import { sky } from '../config/sky';
import { Fog, SkyLight } from './Sky';
import './shore.css';

/**
 * The sea that the homepage comes down to at its end: that of its picture (scripts/sea.py), with
 * waves that heave, in the light of the hour, and with the words of the site in its sky. The
 * picture is fetched once the reader is near. The page of the stars has its chart in that sky.
 */
export default function Shore({ words = false }: { words?: boolean }) {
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
    <div className="shore" ref={shore}>
      <span className="sea-view" aria-hidden="true">
        <i className="sea" />
        <i className="sea is-wave" />
        <i className="sea is-surf" />
      </span>
      {sky.light && <SkyLight />}
      <Fog />
      {words && <p className="shore-words">Logic in code. Poetry in life.</p>}
    </div>
  );
}
