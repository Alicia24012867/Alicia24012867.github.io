import { listenForSearch } from '../search/open';
import { recolourClockStrip } from '../clockStrip';
import { clickPetals } from '../components/petals/click';
import '../components/petals/petals.css';
import { blogUrl, docsUrl, homeUrl, wikiUrl } from '../config/sites.mjs';
import { postDay } from '../content/day';
import { pageDrawn, pageLeave } from '../navigation';
import { keepForOffline } from '../offline';
import { clearOpening } from '../opening';
import { afterPassage, spreadFrom, watchPassage } from '../passage';
import { followTheme, savedTheme, showTheme } from '../theme';
import { waitIn, warmWaiting, type Wait } from '../wait';
import { eachPage } from './eachPage';

listenForSearch();
keepForOffline();
warmWaiting();
let stopOpening: (() => void) | undefined = clearOpening();
let pageWait: Wait | undefined;
const wholeWait = '.waiting[data-whole]';

const siteOrigins = new Set([homeUrl, blogUrl, wikiUrl, docsUrl].map((url) => new URL(url).origin));
/** Whether a page is to be expected from this address, and not a file. */
const opensPage = ({ pathname }: { pathname: string }) =>
  !pathname.startsWith('/api/') && !/\.(?!html?$)[a-z0-9]+$/i.test(pathname);

// The browser itself loads a page of another of the four sites, and this one stays until it comes.
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link =
    event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
  if (link.origin !== location.origin && siteOrigins.has(link.origin) && opensPage(link))
    pageWait = waitIn(document.body, 'Loading page');
});
window.addEventListener('pagehide', () => {
  pageWait?.end();
  pageWait = undefined;
});

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let stopPetals: ReturnType<typeof clickPetals>;
let petalsActive = false;
function syncPetals() {
  const want = !calm.matches && !!document.querySelector('.petals');
  if (want === petalsActive) return;
  stopPetals?.();
  stopPetals = undefined;
  petalsActive = want;
  if (want) stopPetals = clickPetals();
}
syncPetals();
calm.addEventListener('change', syncPetals);

const root = document.documentElement;
function theme(value: 'day' | 'night') {
  showTheme(value);
  const button = document.querySelector<HTMLButtonElement>('.theme-toggle');
  if (button) {
    button.title = value === 'day' ? 'Switch to dark theme' : 'Switch to light theme';
    button.setAttribute('aria-label', button.title);
  }
}
followTheme((value) => {
  if (document.querySelector('.theme-toggle')) theme(value);
});
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element && event.target.closest('.theme-toggle');
  if (!button) return;
  void spreadFrom(button, () => {
    button.classList.add('is-turned');
    theme(root.dataset.theme === 'night' ? 'day' : 'night');
  }).then(() => afterPassage(recolourClockStrip));
});

/** Pauses infinite CSS animations once they scroll off screen or behind the frosted header. */
let stopResting: (() => void) | undefined;
let restingUnderGlass: boolean | undefined;
function watchResting(underGlass: boolean) {
  if (restingUnderGlass === underGlass && stopResting) return;
  stopResting?.();
  restingUnderGlass = underGlass;
  const covered = underGlass
    ? (document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0)
    : -40;
  const observer = new IntersectionObserver(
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
      if (!effect.target.closest(`.site-header, dialog, ${wholeWait}`))
        observer.observe(effect.target);
    }
  };
  const begins = () => {
    frame ||= requestAnimationFrame(look);
  };
  begins();
  document.addEventListener('animationstart', begins);
  stopResting = () => {
    restingUnderGlass = undefined;
    cancelAnimationFrame(frame);
    document.removeEventListener('animationstart', begins);
    observer.disconnect();
    for (const rested of document.querySelectorAll('[data-unseen]'))
      rested.removeAttribute('data-unseen');
  };
}

const watch = new IntersectionObserver((entries) => {
  const entry = entries[entries.length - 1];
  if (!entry.target.isConnected) return;
  document.querySelector('.site-header')?.classList.toggle('is-in-the-sky', entry.isIntersecting);
  watchResting(!entry.isIntersecting);
});

const builtYear = Number(import.meta.env.VITE_BUILT_YEAR);
// HTML is made at build time; after New Year, update the footer year and year-omitted listing dates.
function refreshYear() {
  const now = new Date();
  const year = now.getFullYear();
  if (!builtYear || year === builtYear) return;
  const copyright = document.querySelector('.site-footer > span');
  if (copyright?.textContent)
    copyright.textContent = copyright.textContent.replace(String(builtYear), String(year));
  for (const time of document.querySelectorAll<HTMLTimeElement>('.entry-day time[datetime]')) {
    const date = time.getAttribute('datetime');
    if (date) time.textContent = postDay(date, now);
  }
}

eachPage('body', () => {
  syncPetals();
  if (document.querySelector('.theme-toggle')) {
    let value: 'day' | 'night' = root.dataset.theme === 'night' ? 'night' : 'day';
    if (!root.dataset.theme) {
      try {
        value = savedTheme();
      } catch {
        value = 'day';
      }
    }
    theme(value);
  }
  refreshYear();
  watch.disconnect();
  stopResting?.();
  stopResting = undefined;
  const top = document.querySelector('.page-top');
  if (top) {
    watch.observe(top);
    watchResting(false);
  }
});

function carry(page: Document, path: string) {
  const title =
    page.querySelector('.reading-header .article-title') ??
    [...page.querySelectorAll<HTMLAnchorElement>('.article-title a')]
      .find((link) => link.pathname === path)
      ?.closest('.article-title');
  if (!title) return;
  if (page === document) {
    const box = title.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) return;
  }
  title.setAttribute('data-carried', '');
}

document.addEventListener('astro:before-preparation', (event) => {
  const load = event.loader;
  event.loader = async () => {
    const wait = waitIn(document.body, 'Loading page');
    pageWait = wait;
    const stop = () => {
      if (pageWait === wait) {
        wait.end();
        pageWait = undefined;
      }
    };
    // Defer abort cleanup by a microtask so a replacement navigation can take over first.
    event.signal.addEventListener('abort', () => queueMicrotask(stop), { once: true });
    try {
      await load();
    } catch (error) {
      stop();
      throw error;
    }
    if (event.signal.aborted) return stop();
    // The router leaves what it cannot show to the browser, which takes its time as well.
    if (event.defaultPrevented) {
      if (!opensPage(event.to)) stop();
      return;
    }
    if (calm.matches) return;
    root.dataset.passage = 'page';
    if (!document.querySelector(wholeWait)) carry(document, event.to.pathname);
  };
});
// React remembers the formula link even after Astro removes it from the head.
let math: HTMLLinkElement | null = null;
document.addEventListener('astro:before-swap', (event) => {
  const waited = document.querySelector(wholeWait);
  pageWait?.end();
  pageWait = undefined;
  stopOpening?.();
  stopOpening = undefined;
  document.querySelector('.opening')?.remove();
  stopResting?.();
  stopResting = undefined;
  window.dispatchEvent(new Event(pageLeave));
  const next = event.newDocument;
  next.querySelector('.opening')?.remove();
  math ??= document.head.querySelector('link[data-precedence="math"]');
  if (math && next.querySelector('meta[name="locked-article"]'))
    next.head.prepend(math.isConnected ? math.cloneNode() : math);
  const nextThemed = !!next.querySelector('.theme-toggle');
  for (const attr of root.attributes)
    if (/^data-(reading-|passage)/.test(attr.name) || (nextThemed && attr.name === 'data-theme'))
      next.documentElement.setAttribute(attr.name, attr.value);
  if (nextThemed && !next.documentElement.dataset.theme) {
    try {
      next.documentElement.dataset.theme = savedTheme();
    } catch {
      next.documentElement.dataset.theme = 'day';
    }
  }
  if (calm.matches) event.viewTransition.skipTransition();
  else {
    watchPassage(event.viewTransition);
    if (!waited) carry(next, event.from.pathname);
  }
  event.viewTransition.finished.finally(() => {
    if (root.dataset.passage === 'page') delete root.dataset.passage;
    document.querySelector('[data-carried]')?.removeAttribute('data-carried');
  });
});
document.addEventListener('astro:after-swap', pageDrawn);
