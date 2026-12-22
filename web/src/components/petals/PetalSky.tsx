import { useEffect, useRef } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { loadPetals } from './useBlossoms';

/** A few petals on the breeze across the sky they are placed in, behind its words. */
export default function PetalSky({ count }: { count: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const sky = canvas.current;
    if (calm || !sky || !count) return;
    let gone = false;
    let close: (() => void) | undefined;
    // After the page has everything it needs, so the petals never compete with it.
    const open = () =>
      loadPetals().then(
        ({ openSky }) => {
          if (!gone) close = openSky(sky, count);
        },
        () => {
          // Without the code the sky is clear.
        },
      );
    if (document.readyState === 'complete') open();
    else window.addEventListener('load', open, { once: true });
    return () => {
      gone = true;
      window.removeEventListener('load', open);
      close?.();
    };
  }, [calm, count]);
  return <canvas className="petal-sky" ref={canvas} aria-hidden="true" />;
}
