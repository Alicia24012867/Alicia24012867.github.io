import { useEffect, type RefObject } from 'react';

/** How far a card leans, in degrees, when the pointer is at its edge. */
const most = 2.6;

/** Lets the cards of a grid lean towards the pointer and catch a little of its light, and the views
 * in their windows open up behind it: this says where the pointer is on a card, from -1 at one edge
 * to 1 at the other for the views, and home.css and windows.css do the rest. */
export function useTilt(grid: RefObject<HTMLElement | null>, card: string) {
  useEffect(() => {
    const element = grid.current;
    if (!element) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !(event.target instanceof Element)) return;
      const under = event.target.closest<HTMLElement>(card);
      if (!under) return;
      const { left, top, width, height } = under.getBoundingClientRect();
      const x = (event.clientX - left) / width;
      const y = (event.clientY - top) / height;
      under.style.setProperty('--aside', ((x - 0.5) * 2).toFixed(2));
      under.style.setProperty('--below', ((y - 0.5) * 2).toFixed(2));
      under.style.setProperty('--light-x', `${(x * 100).toFixed(1)}%`);
      under.style.setProperty('--light-y', `${(y * 100).toFixed(1)}%`);
      under.style.setProperty('--lean-x', `${((0.5 - y) * 2 * most).toFixed(2)}deg`);
      under.style.setProperty('--lean-y', `${((x - 0.5) * 2 * most).toFixed(2)}deg`);
    };
    element.addEventListener('pointermove', onMove, { passive: true });
    return () => element.removeEventListener('pointermove', onMove);
  }, [grid, card]);
}
