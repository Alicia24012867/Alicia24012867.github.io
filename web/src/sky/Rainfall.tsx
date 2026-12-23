import { useEffect, useRef } from 'react';
import { afterLoad } from '../afterLoad';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useWeather } from './weather';

/**
 * Rain and snow on the sea at the end of a page, or outside a window, whose `frame` is a picture that
 * is clear where the room is. In the skies they fall with the petals.
 */
export default function Rainfall({ frame, horizon }: { frame?: string; horizon: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { rain, snow, sight } = useWeather();
  const falls = !calm && !!(rain || snow || (frame && sight && sight !== 'rainbow'));
  useEffect(() => {
    if (!falls) return;
    return afterLoad(
      () => import('./pour'),
      ({ pour }) => pour(canvas.current!, horizon, frame),
    );
  }, [falls, horizon, frame]);
  return falls ? <canvas className="rainfall" ref={canvas} aria-hidden="true" /> : null;
}
