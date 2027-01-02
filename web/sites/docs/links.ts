import { eachPage } from '../../src/layouts/eachPage';
import { loadEngine, openPdf } from './pdf';

const reads = (path: string) => /\/read\/$/.test(path);

// What reading needs is fetched while a pointer rests on its link, and the PDF with the press.
eachPage('.docs', (site) => {
  const listeners = new AbortController();
  const { signal } = listeners;
  for (const link of site.querySelectorAll<HTMLAnchorElement>('a[href*="/read/"]')) {
    if (link.origin !== location.origin || !reads(link.pathname)) continue;
    const prepare = () => void loadEngine().catch(() => {});
    link.addEventListener('pointerenter', prepare, { signal });
    link.addEventListener('focus', prepare, { signal });
  }
  const sheet = site.querySelector<HTMLElement>('.doc-sheet');
  if (sheet)
    site.addEventListener(
      'pointerdown',
      (event) => {
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="/read/"]');
        if (
          !link ||
          link.origin !== location.origin ||
          link.pathname !== location.pathname + 'read/' ||
          event.button ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        openPdf(sheet.dataset, true);
      },
      { signal },
    );
  return () => listeners.abort();
});

// The first page travels from its preview to the place where it is read, and back.
document.addEventListener('astro:before-preparation', (event) => {
  const load = event.loader;
  event.loader = async () => {
    await load();
    if (event.signal.aborted || event.defaultPrevented) return;
    const next = event.newDocument;
    const sheet = document.querySelector('.doc-sheet, .pdf-page');
    sheet?.classList.remove('carried-sheet');
    const other = next.querySelector('.doc-sheet, .pdf-page');
    if (!sheet || !other || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { from, to } = event;
    if (from.pathname + 'read/' !== to.pathname && to.pathname + 'read/' !== from.pathname) return;
    // One that is scrolled away would fly in from far off, or fly off to a later page.
    if (sheet.getBoundingClientRect().bottom < 0 || to.hash) return;
    sheet.classList.add('carried-sheet');
    other.classList.add('carried-sheet');
  };
});
