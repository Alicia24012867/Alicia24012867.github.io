/**
 * How one sight gives way to the next: night, or day, spreads over the page from the button
 * that calls it, a page dissolves into the one after it, and a photo grows out of its place in
 * the text and goes back to it (styles/passage.css). Browsers without view transitions, and
 * readers who ask for less motion, see the change at once.
 */
type Kind = 'theme' | 'page' | 'photo';

const root = document.documentElement;
let passing: ViewTransition | undefined;

/** Registers a browser view transition started elsewhere (such as Astro's router) so clicks cut it short. */
export function watchPassage(passage: ViewTransition) {
  passing = passage;
  passage.ready.catch(() => {});
  passage.finished
    .catch(() => {})
    .finally(() => {
      if (passing !== passage) return;
      passing = undefined;
      delete root.dataset.passage;
    });
}

/** Makes a change to the page, such as drawing another in its place, as a passage of a kind. */
export async function pass(kind: Kind, change: () => void | Promise<void>) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || document.hidden || !('startViewTransition' in document)) return change();
  root.dataset.passage = kind;
  const passage = document.startViewTransition(change);
  // Another change may cut it short, or the browser may skip it: the page changes all the same.
  watchPassage(passage);
  await passage.updateCallbackDone;
}

/** Does something once the page stands still again: at once, unless a passage is under way. */
export function afterPassage(task: () => void) {
  if (passing) passing.finished.catch(() => {}).finally(task);
  else task();
}

/** Lets a change of theme spread over the page from the middle of `button`. */
export function spreadFrom(button: Element, change: () => void) {
  const { left, top, width, height } = button.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const { innerWidth, innerHeight } = window;
  // To the corner of the screen furthest from there.
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--from-x', `${x}px`);
  root.style.setProperty('--from-y', `${y}px`);
  root.style.setProperty('--far', `${far}px`);
  return pass('theme', change);
}

// Meanwhile the browser shows pictures of the page, which take no clicks. A press ends the
// passage there and then, and its click goes to what lies under it.
let caught = false;
window.addEventListener(
  'pointerdown',
  () => {
    caught = !!passing;
    passing?.skipTransition();
  },
  true,
);
window.addEventListener(
  'click',
  (event) => {
    if (!caught || event.target !== root) return;
    caught = false;
    const { clientX, clientY, ctrlKey, metaKey, shiftKey, altKey } = event;
    const init = { clientX, clientY, ctrlKey, metaKey, shiftKey, altKey };
    document
      .elementFromPoint(clientX, clientY)
      ?.dispatchEvent(new MouseEvent('click', { ...init, bubbles: true, cancelable: true }));
  },
  true,
);
