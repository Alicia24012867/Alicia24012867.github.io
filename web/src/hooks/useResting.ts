import { useEffect } from 'react';

/**
 * What moves without end rests while it is out of sight: the clouds over an article someone reads,
 * the flowers at its foot. Whatever begins such a motion is found, and marked `data-unseen` for as
 * long as it is off the screen (styles/motion.css), so a page left alone costs next to nothing.
 * Behind the glass of the header it is as good as unseen, and the glass would be painted anew for
 * all that moves there.
 */
export function useResting(underGlass: boolean) {
  useEffect(() => {
    const covered = underGlass
      ? (document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0)
      : -40;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries)
          target.toggleAttribute('data-unseen', !isIntersecting);
      },
      { rootMargin: `${-covered}px 40px 40px` },
    );
    let frame = 0;
    const look = () => {
      frame = 0;
      for (const animation of document.getAnimations()) {
        const { effect } = animation;
        if (!(animation instanceof CSSAnimation) || !(effect instanceof KeyframeEffect)) continue;
        if (!effect.target || effect.getTiming().iterations !== Infinity) continue;
        // The header is always there, and a dialog is over it.
        if (!effect.target.closest('.site-header, dialog')) watch.observe(effect.target);
      }
    };
    // They begin many at a time.
    const begins = () => {
      frame ||= requestAnimationFrame(look);
    };
    begins();
    document.addEventListener('animationstart', begins);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('animationstart', begins);
      watch.disconnect();
      // The next watch marks only what moves by then.
      for (const rested of document.querySelectorAll('[data-unseen]'))
        rested.removeAttribute('data-unseen');
    };
  }, [underGlass]);
}
