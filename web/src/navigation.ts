/** Sent just before the page is swapped, as `pagehide` would be on leaving it. */
export const pageLeave = 'alicia-page-leave';

/** When it took the place of another, by the page's clock; 0 for the page opened first. */
export let drawnAt = 0;

export function pageDrawn() {
  drawnAt = performance.now();
}
