import { useEffect, useRef } from 'react';
import { afterLoad } from '../afterLoad';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useNow } from './clock';
import { festivalOf, wished, type Festival as Kind } from './festivals';

const kinds: readonly string[] = ['fireworks', 'lanterns'] satisfies Kind[];

/** What stands in the sky on a festive night (config/festivals.ts); on any other, nothing does. */
export default function Festival({ place }: { place: 'home' | 'sea' }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const now = useNow();
  const wish = wished();
  const kind = wish && kinds.includes(wish) ? (wish as Kind) : festivalOf(now);
  useEffect(() => {
    if (!kind || calm) return;
    return afterLoad(
      () => import('./festive'),
      ({ celebrate }) => celebrate(canvas.current!, kind, place),
    );
  }, [kind, calm, place]);
  if (!kind || calm) return null;
  return <canvas className={`festive is-${place}`} ref={canvas} aria-hidden="true" />;
}
