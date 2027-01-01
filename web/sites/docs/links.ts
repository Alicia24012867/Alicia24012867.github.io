import { prefetch } from 'astro:prefetch';
import { eachPage } from '../../src/layouts/eachPage';
import { canRead, openPdf, readingPath } from './pdf';

eachPage('.docs', (site) => {
  if (site.classList.contains('pdf-view') || !canRead()) return;
  const wide = matchMedia('(min-width: 1056px)');
  const listeners = new AbortController();
  for (const link of site.querySelectorAll<HTMLAnchorElement>(
    'a[data-astro-reload]:not([download])',
  )) {
    const pdf = link.pathname;
    const href = pdf + link.hash;
    const path = readingPath(href);
    if (!path || link.origin !== location.origin) continue;
    const change = () => {
      link.href = wide.matches ? path : href;
      link.toggleAttribute('data-astro-reload', !wide.matches);
      if (wide.matches && link.matches('.doc-sheet-link')) prefetch(path);
    };
    change();
    wide.addEventListener('change', change, { signal: listeners.signal });
    link.addEventListener('pointerenter', () => {
      if (wide.matches) prefetch(path);
    });
    link.addEventListener('pointerdown', (event) => {
      if (
        wide.matches &&
        !event.button &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      )
        openPdf(pdf);
    });
  }
  return () => listeners.abort();
});

document.addEventListener('astro:before-preparation', (event) => {
  const load = event.loader;
  event.loader = async () => {
    await load();
    if (event.signal.aborted || event.defaultPrevented) return;
    const next = event.newDocument;
    const sheet = document.querySelector('.doc-sheet, .pdf-sheet');
    sheet?.classList.remove('carried-sheet');
    const other = next.querySelector('.doc-sheet, .pdf-sheet');
    if (!sheet || !other || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { from, to } = event;
    if (from.pathname + 'read/' !== to.pathname && to.pathname + 'read/' !== from.pathname) return;
    // One that is scrolled away would fly in from far off.
    if (sheet.getBoundingClientRect().bottom < 0) return;
    sheet.classList.add('carried-sheet');
    other.classList.add('carried-sheet');
  };
});
