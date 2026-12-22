import { useEffect, type RefObject } from 'react';
import { afterLoad } from '../afterLoad';
import { sky } from '../config/sky';
import { useMediaQuery } from '../hooks/useMediaQuery';

/** Lets the wind blow through the picture in an element. */
export function useBreeze(painting: RefObject<HTMLElement | null>) {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const picture = painting.current?.querySelector('img');
    if (calm || !sky.wind || !picture) return;
    return afterLoad(
      () => import('./wind'),
      ({ blow }) => blow(picture),
    );
  }, [calm, painting]);
}
