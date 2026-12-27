import { recolourClockStrip } from '../clockStrip';
import { clickPetals } from '../components/petals/click';
import '../components/petals/petals.css';
import { postDay } from '../content/day';
import { pageDrawn, pageLeave } from '../navigation';
import { keepForOffline } from '../offline';
import { afterPassage, spreadFrom, watchPassage } from '../passage';
import { followTheme, showTheme } from '../theme';

keepForOffline();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let stop: ReturnType<typeof clickPetals>;
function motion() {
  stop?.();
  if (!calm.matches && document.querySelector('.petals')) stop = clickPetals();
}
motion();
calm.addEventListener('change', motion);

const root = document.documentElement;
function theme(value: 'day' | 'night') {
  showTheme(value);
  const button = document.querySelector<HTMLButtonElement>('.theme-toggle');
  if (button) {
    button.title = value === 'day' ? 'Switch to dark theme' : 'Switch to light theme';
    button.setAttribute('aria-label', button.title);
  }
}
followTheme(theme);
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element && event.target.closest('.theme-toggle');
  if (!button) return;
  void spreadFrom(button, () => {
    button.classList.add('is-turned');
    theme(root.dataset.theme === 'night' ? 'day' : 'night');
  }).then(() => afterPassage(recolourClockStrip));
});

const watch = new IntersectionObserver((entries) => {
  const entry = entries[entries.length - 1];
  if (entry.target.isConnected)
    document.querySelector('.site-header')?.classList.toggle('is-in-the-sky', entry.isIntersecting);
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

document.addEventListener('astro:page-load', () => {
  theme(root.dataset.theme === 'night' ? 'night' : 'day');
  refreshYear();
  watch.disconnect();
  const top = document.querySelector('.page-top');
  if (top) watch.observe(top);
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
    await load();
    if (event.signal.aborted || event.defaultPrevented || calm.matches) return;
    root.dataset.passage = 'page';
    carry(document, event.to.pathname);
  };
});
document.addEventListener('astro:before-swap', (event) => {
  window.dispatchEvent(new Event(pageLeave));
  const next = event.newDocument;
  for (const attr of root.attributes)
    if (/^data-(theme|reading-|passage)/.test(attr.name))
      next.documentElement.setAttribute(attr.name, attr.value);
  if (calm.matches) event.viewTransition.skipTransition();
  else {
    watchPassage(event.viewTransition);
    carry(next, event.from.pathname);
  }
  event.viewTransition.finished.finally(() => {
    if (root.dataset.passage === 'page') delete root.dataset.passage;
    document.querySelector('[data-carried]')?.removeAttribute('data-carried');
  });
});
document.addEventListener('astro:after-swap', pageDrawn);
