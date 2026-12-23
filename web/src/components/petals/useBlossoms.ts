import { useEffect } from 'react';
import { petals } from '../../config/petals';
import { useMediaQuery } from '../../hooks/useMediaQuery';

/** The petals' own code, apart from the page's: it is wanted only once the page has settled. */
export const loadPetals = () => import('./PetalField');

/** Where a press writes, picks or slides something rather than touching the page; and the water,
 * over which it throws a stone. */
const fields = 'input, textarea, select, [contenteditable], [data-no-blossoms], .water';
/** How far, in pixels, and how long, in milliseconds, a finger may stay for a press. */
const still = 8;
const brief = 500;

/** Opens a blossom wherever the reader clicks or taps. */
export function useBlossoms() {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    if (calm || !petals.onClick) return;
    // Followed from the press to its end, so that scrolling, dragging and selecting text open
    // nothing. Clicks would not do: phones send none for a tap on plain text.
    let press: { id: number; x: number; y: number; at: number } | undefined;
    const down = ({
      isPrimary,
      button,
      target,
      pointerId,
      clientX,
      clientY,
      timeStamp,
    }: PointerEvent) => {
      const written = target instanceof Element && target.closest(fields);
      press =
        isPrimary && button === 0 && !written
          ? { id: pointerId, x: clientX, y: clientY, at: timeStamp }
          : undefined;
      if (press) loadPetals().catch(() => {});
    };
    const up = ({ pointerId, clientX, clientY, timeStamp, pointerType }: PointerEvent) => {
      const began = press;
      press = undefined;
      if (began?.id !== pointerId) return;
      if (Math.hypot(clientX - began.x, clientY - began.y) > still) return;
      const touch = pointerType === 'touch';
      if (touch && timeStamp - began.at > brief) return;
      loadPetals().then(
        // Larger under a finger than under a mouse.
        ({ openAt }) => openAt(clientX, clientY, touch ? { size: 23, tossed: 3 } : undefined),
        () => {
          // Without the code, offline for one, a click is only a click.
        },
      );
    };
    const cancel = () => (press = undefined);
    const options = { capture: true, passive: true };
    window.addEventListener('pointerdown', down, options);
    window.addEventListener('pointerup', up, options);
    window.addEventListener('pointercancel', cancel, options);
    return () => {
      window.removeEventListener('pointerdown', down, options);
      window.removeEventListener('pointerup', up, options);
      window.removeEventListener('pointercancel', cancel, options);
    };
  }, [calm]);
}
