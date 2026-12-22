import { useEffect, useRef } from 'react';
import { afterLoad } from '../../afterLoad';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { loadPetals } from './useBlossoms';

/** A few petals on the breeze across the sky they are placed in, behind its words. */
export default function PetalSky({ count }: { count: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const sky = canvas.current;
    if (calm || !sky || !count) return;
    return afterLoad(loadPetals, ({ openSky }) => openSky(sky, count));
  }, [calm, count]);
  return <canvas className="petal-sky" ref={canvas} aria-hidden="true" />;
}
