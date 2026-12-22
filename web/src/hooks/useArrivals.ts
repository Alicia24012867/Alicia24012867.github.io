import { useEffect } from 'react';
import { useMediaQuery } from './useMediaQuery';

/**
 * What is further down the page comes in softly as the reader reaches it. Whatever is marked
 * `data-arrive` and lies below the screen when the page opens waits unseen until it comes up
 * (styles/motion.css). The rest is simply there, as all of it is for readers who ask for less
 * motion, on paper, and without this script.
 */
export function useArrivals() {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    if (calm) return;
    let waiting: HTMLElement[] = [];
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          watch.unobserve(target);
          (target as HTMLElement).dataset.arrive = 'here';
        }
      },
      // A little way in from the bottom; not so far that the end of a page never gets there.
      { rootMargin: '0px 0px -56px 0px' },
    );
    // Once the page is at the place a step back in the history returns to (src/pages.tsx).
    const frame = requestAnimationFrame(() => {
      waiting = [...document.querySelectorAll<HTMLElement>('[data-arrive=""]')].filter(
        (thing) => thing.getBoundingClientRect().top > window.innerHeight,
      );
      for (const thing of waiting) {
        thing.dataset.arrive = 'waiting';
        watch.observe(thing);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      for (const thing of waiting) thing.dataset.arrive = '';
    };
  }, [calm]);
}
