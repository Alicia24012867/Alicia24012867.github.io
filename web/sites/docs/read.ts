import { eachPage } from '../../src/layouts/eachPage';
import { waitIn, type Wait } from '../../src/wait';
import { steadyMarking } from './marking';
import { amount } from './format';
import { leavePdf, loadEngine, openPdf } from './pdf';
import { placeOn, readSheets, Sheets, type Sheet } from './sheets';

const steps = [0.25, 0.33, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

eachPage('.pdf-pages', (place) => {
  const sheets = readSheets(place);
  const side = document.querySelector<HTMLElement>('.pdf-side')!;
  const contents = side.querySelector('.doc-outline');
  const count = side.querySelector('.pdf-now')!;
  const sizes = side.querySelector<HTMLElement>('.pdf-zoom')!;
  const [smaller, usual, larger] = sizes.querySelectorAll('button');
  const slide = document.querySelector<HTMLElement>('.pdf-slide')!;
  const listeners = new AbortController();
  const { signal } = listeners;
  let view: Sheets | undefined;
  let later = 0;
  let frame = 0;
  let zoom = 1;

  /** Where an address leads, even when it was made from a link on a page that is not read yet. */
  const target = (hash = location.hash) => {
    const [, page, y] = /^#page=(\d+)(?:&y=(\d+))?/.exec(decodeURIComponent(hash)) ?? [];
    const sheet = sheets[Number(page) - 1];
    return sheet && { sheet, mark: y ? placeOn(sheet, Number(y)) : sheet.element };
  };
  // The site glides to a place on the page; here that could be past dozens of pages.
  const jump = () => {
    const mark = target()?.mark;
    if (mark && Math.abs(mark.getBoundingClientRect().top) > innerHeight * 2)
      mark.scrollIntoView({ behavior: 'instant' });
  };
  const wanted = target();
  // Opened anew or gone back to, the page is where it was left.
  if (wanted && !history.state?.scrollY) wanted.mark.scrollIntoView({ behavior: 'instant' });

  // Beside the pages the contents are open, above them they are folded, as on an article.
  const fold = side.querySelector('details');
  const narrow = matchMedia('(max-width: 1055.98px)');
  const unfold = () => void (fold && (fold.open = !narrow.matches));
  unfold();
  fold?.classList.add('is-ready');
  narrow.addEventListener('change', unfold, { signal });

  const chapters = [...(contents?.querySelectorAll('a') ?? [])].map((link) => ({
    link,
    mark: document.getElementById(decodeURIComponent(link.hash.slice(1))),
  }));
  let chapter: Element | undefined;

  /** The page in the middle of the window, and the chapter that begins above its upper edge. */
  function follow() {
    frame = 0;
    const edge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 2;
    const middle = innerHeight * 0.45;
    let low = 0;
    for (let high = sheets.length - 1; low < high; ) {
      const half = Math.ceil((low + high) / 2);
      if (sheets[half].element.getBoundingClientRect().top <= middle) low = half;
      else high = half - 1;
    }
    count.textContent = String(low + 1);
    const ended =
      scrollY > 0 && Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
    const now = ended
      ? chapters.at(-1)
      : chapters.filter(({ mark }) => mark && mark.getBoundingClientRect().top <= edge).at(-1);
    if (now?.link === chapter) return;
    chapter?.classList.remove('is-active');
    chapter?.removeAttribute('aria-current');
    chapter = now?.link;
    chapter?.classList.add('is-active');
    chapter?.setAttribute('aria-current', 'location');
    const list = contents?.closest('nav');
    if (!list || !chapter || list.scrollHeight <= list.clientHeight) return;
    // Only the list moves; scrollIntoView would move the pages as well.
    const { top, bottom } = chapter.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (top < bounds.top + 24) list.scrollTop += top - bounds.top - 24;
    else if (bottom > bounds.bottom - 24) list.scrollTop += bottom - bounds.bottom + 24;
  }
  const moved = () => void (frame ||= requestAnimationFrame(follow));

  /** The words over a page grow with it at once, its picture a moment later. */
  function measure() {
    slide.hidden = place.scrollWidth <= place.clientWidth;
    slide.firstElementChild!.setAttribute('style', `width: ${place.scrollWidth}px`);
    const widths = sheets.map(({ element }) => element.clientWidth);
    sheets.forEach(({ element, box }, index) =>
      element.style.setProperty('--total-scale-factor', String(widths[index] / box.width)),
    );
    moved();
    drawLater();
  }
  function drawLater() {
    clearTimeout(later);
    later = window.setTimeout(() => void view?.draw(), 120);
  }

  /** What is at (x, y) in the window stays there. */
  function resize(next: number, x = place.getBoundingClientRect().left, y = innerHeight * 0.3) {
    next = Math.min(steps.at(-1)!, Math.max(steps[0], next));
    if (Math.abs(next - 1) < 0.02) next = 1;
    if (next === zoom) return;
    const away = ({ element }: Sheet) => {
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return Math.hypot(Math.max(top - y, y - bottom, 0), Math.max(left - x, x - right, 0));
    };
    const held = sheets.reduce((a, b) => (away(b) < away(a) ? b : a)).element;
    const before = held.getBoundingClientRect();
    zoom = next;
    place.style.setProperty('--zoom', String(zoom));
    place.classList.toggle('is-large', zoom > 1);
    const words = Math.round(zoom * 100) + '%';
    usual.textContent = words;
    usual.ariaLabel = `Size, ${words}. Back to the usual size`;
    smaller.disabled = zoom <= steps[0];
    larger.disabled = zoom >= steps.at(-1)!;
    const after = held.getBoundingClientRect();
    place.scrollLeft += after.left - x + ((x - before.left) * after.width) / before.width;
    window.scrollBy({
      top: after.top - y + ((y - before.top) * after.height) / before.height,
      behavior: 'instant',
    });
  }
  smaller.onclick = () => resize(steps.filter((step) => step < zoom - 0.01).at(-1) ?? zoom);
  larger.onclick = () => resize(steps.find((step) => step > zoom + 0.01) ?? zoom);
  usual.onclick = () => resize(1);
  sizes.hidden = false;
  // Two fingers on a trackpad arrive as a turned wheel with Ctrl: they enlarge the pages alone.
  place.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const turn = Math.max(-40, Math.min(40, event.deltaMode ? event.deltaY * 16 : event.deltaY));
      resize(zoom * Math.exp(-turn / 100), event.clientX, event.clientY);
    },
    { passive: false, signal },
  );

  // Their own bar would be at the end of the last page, so there is one at the edge of the window.
  slide.addEventListener('scroll', () => (place.scrollLeft = slide.scrollLeft), { signal });
  place.addEventListener('scroll', () => (slide.scrollLeft = place.scrollLeft), { signal });
  const size = new ResizeObserver(measure);
  size.observe(place);
  // Larger pages reach as far as the window does, without what its scrollbar takes.
  const room = () => {
    const { clientWidth } = document.documentElement;
    const { left } = place.getBoundingClientRect();
    place.parentElement!.style.setProperty('--room', clientWidth - left + 'px');
  };
  room();
  window.addEventListener('resize', room, { signal });
  const theme = new MutationObserver(() => void view?.draw());
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  window.addEventListener('hashchange', jump, { signal });
  window.addEventListener('scroll', moved, { passive: true, signal });
  window.visualViewport?.addEventListener('resize', drawLater, { signal });
  window.visualViewport?.addEventListener('scroll', drawLater, { signal });
  steadyMarking(place, signal);

  const file = openPdf(place.dataset.pdf!);
  const total = Number(place.dataset.bytes);
  let awaited: Sheet | undefined;
  let wait: Wait | undefined;
  file.progress = () => wait?.reach(Math.min(1, file.bytes / total), amount(file.bytes, total));
  /** On a slow line the wait is shown on the page that comes next. */
  const begins = (sheet: Sheet) => {
    const { element } = sheet;
    // The first page is there as a picture already, so it is shown below.
    if (element.querySelector('.pdf-first')) sheet = sheets[1] ?? sheet;
    if (sheet === awaited || element.querySelector('canvas')) return;
    wait?.end();
    awaited = sheet;
    wait = waitIn(sheet.element, 'Loading PDF');
    file.progress!();
  };
  const shown = (sheet: Sheet) => {
    sheet.element.querySelector('.pdf-first')?.remove();
    if (sheet === awaited) wait?.end();
  };
  begins(wanted?.sheet ?? sheets[0]);
  void Promise.all([file.ready, loadEngine().catch(() => undefined)]).then(([pdf, library]) => {
    if (signal.aborted) return;
    if (!pdf || !library) {
      wait?.end();
      document.querySelector<HTMLElement>('.pdf-failed')!.hidden = false;
      return;
    }
    view = new Sheets(sheets, pdf, library, begins, shown);
  });

  return () => {
    listeners.abort();
    view?.close();
    size.disconnect();
    theme.disconnect();
    clearTimeout(later);
    cancelAnimationFrame(frame);
    file.progress = undefined;
    wait?.end();
    leavePdf();
  };
});
