import { takeFocus } from '../../src/focus';
import { eachPage } from '../../src/layouts/eachPage';
import { ofInputMethod, openSearch } from '../../src/search/open';
import { loadText } from '../../src/search/pdf';
import { waitIn, type Wait } from '../../src/wait';
import { steadyMarking } from './marking';
import { amount } from './format';
import { markHit, unmarkHits } from './hits';
import { address } from './places';
import { leavePdf, openPdf } from './pdf';
import { readDocPlaces, writeDocPlace } from './progress';
import { findInPages, firstMatch, stepMatchIndex, type PdfMatch } from './search';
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
  const notice = document.querySelector<HTMLElement>('.pdf-failed')!;
  const signature = document.querySelector('.pdf-signature .handwritten-signature');
  let view: Sheets | undefined;
  let held: Sheet | undefined;
  let resume: { sheet: Sheet; top: number } | undefined;
  let later = 0;
  let frame = 0;
  let zoom = 1;
  let unsign: (() => void) | undefined;
  let onZoomChange: (() => void) | undefined;
  let onWords: ((sheet: Sheet) => void) | undefined;

  /** Where an address leads, even when it was made from a link on a page that is not read yet. */
  const target = (hash = location.hash) => {
    const point = address(hash, sheets.length);
    if (!point) return;
    const sheet = sheets[point.page - 1];
    return { sheet, mark: placeOn(sheet, point.y) };
  };
  const jump = () => {
    if (history.state?.scrollY) return;
    const wanted = target();
    if (!wanted || resume) return;
    held = wanted.sheet;
    wanted.mark.scrollIntoView({ behavior: 'instant' });
    moved();
  };

  // Beside the pages the contents are open, above them they are folded, as on an article.
  const fold = side.querySelector('details');
  const narrow = matchMedia('(max-width: 1055.98px)');
  /** At once: while they glide shut the pages below still move, and the window misses its page. */
  const unfold = () => {
    if (!fold) return;
    fold.classList.remove('is-ready');
    fold.open = !narrow.matches;
    // Only a fold that is ready glides, so it takes its new height before it is.
    fold.getBoundingClientRect();
    fold.classList.add('is-ready');
  };
  unfold();
  narrow.addEventListener('change', unfold, { signal });

  const chapters = [...(contents?.querySelectorAll('a') ?? [])]
    .map((link) => ({
      link,
      mark: target(link.hash)?.mark,
      top: Infinity,
    }))
    .reverse();
  let chapter: Element | undefined;
  let edge = 0;
  let current = sheets[0];
  const ended = () =>
    scrollY > 0 && Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;

  /** Find the row at a given height, including all its columns. */
  function row(y: number) {
    let low = 0;
    for (let high = sheets.length - 1; low < high; ) {
      const half = Math.ceil((low + high) / 2);
      if (sheets[half].element.getBoundingClientRect().top <= y) low = half;
      else high = half - 1;
    }
    const top = sheets[low].element.getBoundingClientRect().top;
    let first = low;
    while (first && sheets[first - 1].element.getBoundingClientRect().top === top) first--;
    return sheets.slice(first, low + 1);
  }

  function follow() {
    frame = 0;
    if (resume) return;
    const end = ended();
    const here = row(innerHeight * 0.45);
    current = end ? sheets.at(-1)! : held && here.includes(held) ? held : here[0];
    if (count.textContent !== String(current.number)) count.textContent = String(current.number);
    if (!view || !current.drawn) begins(current);
    const now = end ? chapters[0] : chapters.find(({ top }) => top <= scrollY + edge);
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
    if (top < bounds.top + 24 || bottom > bounds.bottom - 24)
      list.scrollTop += (top + bottom - bounds.top - bounds.bottom) / 2;
  }
  const moved = () => void (frame ||= requestAnimationFrame(follow));

  /** The words over a page grow with it at once, its picture a moment later. */
  function measure() {
    if (resume) return;
    slide.hidden = place.scrollWidth <= place.clientWidth;
    if (slide.hidden) place.removeAttribute('tabindex');
    else place.tabIndex = 0;
    slide.firstElementChild!.setAttribute('style', `width: ${place.scrollWidth}px`);
    const width = sheets[0].element.clientWidth;
    for (const { element, box } of sheets)
      element.style.setProperty('--total-scale-factor', String(width / box.width));
    edge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 2;
    for (const item of chapters)
      item.top = item.mark ? item.mark.getBoundingClientRect().top + scrollY : Infinity;
    moved();
    drawLater();
  }
  function drawLater() {
    clearTimeout(later);
    later = window.setTimeout(() => void view?.draw(), 120);
  }

  /** What is at (x, y) in the window stays there. */
  function resize(next: number, x?: number, y = innerHeight * 0.3) {
    if (resume) return;
    const button = x === undefined;
    const start = button && scrollY === 0;
    const end = button && ended();
    const point = x ?? place.getBoundingClientRect().left;
    next = Math.min(steps.at(-1)!, Math.max(steps[0], next));
    if (Math.abs(next - 1) < 0.02) next = 1;
    if (next === zoom) return;
    const away = ({ element }: Sheet) => {
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return Math.hypot(Math.max(top - y, y - bottom, 0), Math.max(left - point, point - right, 0));
    };
    const here = row(y);
    held =
      button && held && here.includes(held)
        ? held
        : here.reduce((a, b) => (away(b) < away(a) ? b : a));
    const before = held.element.getBoundingClientRect();
    x = Math.max(before.left, Math.min(before.right, point));
    // With the buttons, the head of a page that is in sight stays where it is.
    y = button && before.top > 0 ? before.top : Math.max(before.top, Math.min(before.bottom, y));
    zoom = next;
    place.style.setProperty('--zoom', String(zoom));
    place.classList.toggle('is-large', zoom > 1);
    const words = Math.round(zoom * 100) + '%';
    usual.textContent = words;
    usual.ariaLabel = `Size, ${words}. Back to the usual size`;
    smaller.disabled = zoom <= steps[0];
    larger.disabled = zoom >= steps.at(-1)!;
    const after = held.element.getBoundingClientRect();
    place.scrollLeft += after.left - x + ((x - before.left) * after.width) / before.width;
    window.scrollBy({
      top: start
        ? 0
        : end
          ? document.documentElement.scrollHeight
          : after.top - y + ((y - before.top) * after.height) / before.height,
      behavior: 'instant',
    });
    onZoomChange?.();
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

  place.addEventListener(
    'keydown',
    (event) => {
      if (slide.hidden || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      place.scrollBy({ left: event.key === 'ArrowLeft' ? -80 : 80 });
    },
    { signal },
  );
  // Their own bar would be at the end of the last page, so there is one at the edge of the window.
  slide.addEventListener('scroll', () => (place.scrollLeft = slide.scrollLeft), { signal });
  place.addEventListener('scroll', () => (slide.scrollLeft = place.scrollLeft), { signal });
  const size = new ResizeObserver(measure);
  size.observe(place);
  size.observe(side);
  // Larger pages reach as far as the window does, without what its scrollbar takes.
  const room = () => {
    const { clientWidth } = document.documentElement;
    const { left } = place.parentElement!.getBoundingClientRect();
    place.parentElement!.style.setProperty('--room', clientWidth - left + 'px');
  };
  room();
  window.addEventListener('resize', room, { signal });
  function density() {
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', density, {
      once: true,
      signal,
    });
    drawLater();
  }
  density();
  const theme = new MutationObserver(() => void view?.draw());
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  window.addEventListener('hashchange', jump, { signal });
  window.addEventListener('scroll', moved, { passive: true, signal });
  window.visualViewport?.addEventListener('resize', drawLater, { signal });
  window.visualViewport?.addEventListener('scroll', drawLater, { signal });
  steadyMarking(place, signal);

  const total = Number(place.dataset.bytes);
  let file: ReturnType<typeof openPdf>;
  let awaited: Sheet | undefined;
  let wait: Wait | undefined;
  function stopWaiting() {
    wait?.end();
    wait = awaited = undefined;
  }
  function begins(sheet: Sheet) {
    if (sheet.element.querySelector('.pdf-first')) sheet = sheets[1] ?? sheet;
    if (sheet === awaited || sheet.drawn) return;
    stopWaiting();
    awaited = sheet;
    wait = waitIn(sheet.element, 'Loading PDF');
    file.progress?.();
  }
  function shown(sheet: Sheet) {
    sheet.element.querySelector('.pdf-first')?.remove();
    if (sheet === awaited) stopWaiting();
  }

  /** Notes end as posts do: once they are there, the pen signs them. */
  async function sign() {
    const signed = view;
    if (!signature) return;
    const { animateSignature, signatureSvg } = await import('./signature');
    if (!signed || view !== signed) return;
    signature.innerHTML = signatureSvg('signature');
    unsign = animateSignature(signature.querySelector('svg')!);
  }

  function close() {
    view?.close();
    view = undefined;
    unsign?.();
    unsign = undefined;
    signature?.replaceChildren();
    file.progress = file.failed = undefined;
    stopWaiting();
    leavePdf(file);
  }

  function failed() {
    if (signal.aborted || resume) return;
    const here = row(innerHeight * 0.45);
    const sheet =
      awaited && here.includes(awaited) ? awaited : (here.find((item) => !item.drawn) ?? current);
    resume = { sheet, top: sheet.element.getBoundingClientRect().top };
    close();
    // Keep the pages already in sight, but no long run of empty paper.
    for (const item of sheets) {
      item.element.hidden = !item.drawn && item !== sheet;
      item.page = undefined;
    }
    const { element } = sheet;
    if (sheet.drawn) element.before(notice);
    else {
      element.querySelector('.pdf-first')?.remove();
      element.querySelector('.pdf-words')?.remove();
      sheet.written = false;
      delete element.dataset.whole;
      element.append(notice);
    }
    count.textContent = String(sheet.number);
    notice.hidden = false;
    slide.hidden = true;
    sizes.hidden = true;
    place.scrollLeft = 0;
    notice.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  async function open() {
    const next = openPdf(place.dataset);
    file = next;
    file.progress = () => wait?.reach(file.bytes / total, amount(file.bytes, total));
    file.failed = failed;
    begins(current);
    const result = await file.ready;
    if (signal.aborted || next !== file || resume) return;
    if (!result) return failed();
    view = new Sheets(sheets, result.pdf, result.library, begins, shown, failed, (sheet) =>
      onWords?.(sheet),
    );
    sign().catch(() => {});
  }

  /** After a failure: as the connection comes back, or the reader presses a chapter. */
  function again() {
    if (!resume) return;
    notice.hidden = true;
    sizes.hidden = false;
    for (const { element } of sheets) element.hidden = false;
    const { sheet, top } = resume;
    if (sheet.whole) sheet.element.dataset.whole = '';
    resume = undefined;
    current = held = sheet;
    window.scrollBy({
      top: sheet.element.getBoundingClientRect().top - top,
      behavior: 'instant',
    });
    measure();
    void open();
  }
  window.addEventListener('online', again, { signal });
  contents?.addEventListener('click', again, { signal });

  const storage = () => {
    try {
      return window.localStorage;
    } catch {
      return undefined;
    }
  };
  const docKey = window.location.pathname;
  const resumeBar = document.querySelector<HTMLElement>('.pdf-resume');
  const resumeGo = resumeBar?.querySelector<HTMLButtonElement>('.pdf-resume-go');
  const resumeClose = resumeBar?.querySelector<HTMLButtonElement>('.pdf-resume-close');
  const canRestoreZoom = () => !matchMedia('(pointer: coarse), (max-width: 600px)').matches;
  let holdingResume = false;
  let saveTimer = 0;
  const flushSave = () => {
    if (holdingResume || resume) return;
    writeDocPlace(storage(), docKey, current.number, sheets.length, zoom);
  };
  const scheduleSave = () => {
    if (holdingResume || resume) return;
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flushSave, 350);
  };
  onZoomChange = scheduleSave;
  const hideResume = () => {
    holdingResume = false;
    if (resumeBar) resumeBar.hidden = true;
  };
  const savedPlace =
    !location.hash && !history.state?.scrollY ? readDocPlaces(storage())[docKey] : undefined;
  if (
    savedPlace &&
    savedPlace.page > 1 &&
    savedPlace.page <= sheets.length &&
    resumeBar &&
    resumeGo
  ) {
    holdingResume = true;
    resumeGo.textContent = `Continue from page ${savedPlace.page}`;
    resumeBar.hidden = false;
    resumeGo.addEventListener(
      'click',
      () => {
        hideResume();
        if (savedPlace.zoom && savedPlace.zoom !== 1 && canRestoreZoom()) resize(savedPlace.zoom);
        const sheet = sheets[savedPlace.page - 1];
        if (sheet) {
          current = held = sheet;
          sheet.element.scrollIntoView({ behavior: 'instant' });
          moved();
        }
      },
      { signal },
    );
    resumeClose?.addEventListener(
      'click',
      () => {
        hideResume();
        writeDocPlace(storage(), docKey, 1, sheets.length, 1);
      },
      { signal },
    );
  } else if (savedPlace?.zoom && savedPlace.zoom !== 1 && !location.hash && canRestoreZoom()) {
    resize(savedPlace.zoom);
  }
  window.addEventListener(
    'scroll',
    () => {
      if (holdingResume && scrollY > innerHeight * 1.5) hideResume();
      scheduleSave();
    },
    { passive: true, signal },
  );
  window.addEventListener('pagehide', flushSave, { signal });

  // Night-mode toggle between site-ink recolouring and original white PDF paper.
  const paperToggle = side.querySelector<HTMLButtonElement>('.pdf-paper-toggle');
  const setPaper = (original: boolean) => {
    const root = document.documentElement;
    if (original) root.dataset.pdfPaper = 'original';
    else delete root.dataset.pdfPaper;
    if (paperToggle) paperToggle.textContent = original ? 'Night ink' : 'Original paper';
    void view?.draw();
  };
  if (paperToggle) {
    paperToggle.hidden = false;
    paperToggle.addEventListener(
      'click',
      () => setPaper(document.documentElement.dataset.pdfPaper !== 'original'),
      { signal },
    );
  }

  // Lazy cross-page search over the build-generated plain-text index (data-text).
  const textUrl = place.dataset.text;
  const findToggle = document.querySelector<HTMLButtonElement>('.pdf-find-toggle');
  const findBox = document.querySelector<HTMLElement>('.pdf-find');
  const findInput = findBox?.querySelector<HTMLInputElement>('.pdf-find-input');
  const findCount = findBox?.querySelector<HTMLElement>('.pdf-find-count');
  const findPrev = findBox?.querySelector<HTMLButtonElement>('.pdf-find-prev');
  const findNext = findBox?.querySelector<HTMLButtonElement>('.pdf-find-next');
  const findClose = findBox?.querySelector<HTMLButtonElement>('.pdf-find-close');
  const findList = findBox?.querySelector<HTMLOListElement>('.pdf-find-results');
  if (
    textUrl &&
    findToggle &&
    findBox &&
    findInput &&
    findCount &&
    findPrev &&
    findNext &&
    findClose &&
    findList
  ) {
    findToggle.hidden = false;
    let matches: PdfMatch[] = [];
    let isTruncated = false;
    let matchIndex = -1;
    const pagesOfBook = () => loadText(textUrl, location.href).catch(() => undefined);

    /** A match on a page whose words are still to come, and where the window stands until then. */
    let sought: { sheet: Sheet; nth: number; top: number } | undefined;
    const forget = () => {
      sought = undefined;
      unmarkHits(place);
    };
    /** Marks a match and, unless the reader has moved on, brings it into sight. */
    const showMatch = (sheet: Sheet, nth: number, follow = true) => {
      const found = markHit(sheet, findInput.value, nth, matches[matchIndex].separate);
      if (!found || !follow) return !!found;
      // On a phone the keyboard lies over the pages.
      const foot = Math.min(innerHeight, visualViewport?.height ?? innerHeight);
      if (found.top < edge || found.bottom > foot - 24)
        window.scrollBy({
          top: (found.top + found.bottom) / 2 - foot * 0.45,
          behavior: 'instant',
        });
      const seen = place.getBoundingClientRect();
      if (found.left < seen.left || found.right > seen.right)
        place.scrollLeft += (found.left + found.right - seen.left - seen.right) / 2;
      return true;
    };
    onWords = (sheet) => {
      if (sought?.sheet !== sheet) return;
      showMatch(sheet, sought.nth, Math.abs(scrollY - sought.top) < 2);
      sought = undefined;
    };

    const goMatch = (next: number) => {
      if (!matches.length) return;
      matchIndex = ((next % matches.length) + matches.length) % matches.length;
      const item = matches[matchIndex];
      findCount.textContent = `${matchIndex + 1} / ${matches.length}${isTruncated ? '+' : ''}`;
      findList
        .querySelectorAll('button')
        .forEach((btn, idx) => btn.classList.toggle('is-active', idx === matchIndex));
      // The list would cover what was chosen from it.
      findList.hidden = true;
      const sheet = sheets[item.page - 1];
      if (sheet) {
        again();
        hideResume();
        forget();
        current = held = sheet;
        if (!showMatch(sheet, item.nth)) {
          sheet.element.scrollIntoView({ behavior: 'instant' });
          sought = { sheet, nth: item.nth, top: scrollY };
        }
        moved();
      }
    };
    const stepMatch = (delta: 1 | -1) => {
      const next = stepMatchIndex(matchIndex, matches.length, delta);
      if (next >= 0) goMatch(next);
    };

    const renderMatches = (found: PdfMatch[], truncated: boolean) => {
      forget();
      matches = found;
      isTruncated = truncated;
      matchIndex = -1;
      findList.replaceChildren();
      findPrev.disabled = findNext.disabled = !found.length;
      if (!findInput.value.trim()) {
        findCount.textContent = '';
        findList.hidden = true;
        return;
      }
      if (!found.length) {
        findCount.textContent = '';
        const row = document.createElement('li');
        row.className = 'pdf-find-none';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Search everywhere';
        button.onclick = () => {
          closeFind();
          openSearch(findInput.value);
        };
        row.append('Not in this PDF.', button);
        findList.append(row);
        findList.hidden = false;
        return;
      }
      findCount.textContent = `${found.length}${truncated ? '+' : ''}`;
      const fragment = document.createDocumentFragment();
      found.forEach((item, idx) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        const snippet = document.createElement('span');
        snippet.className = 'pdf-find-snippet';
        snippet.append(document.createTextNode(item.before));
        const mark = document.createElement('mark');
        mark.className = 'search-mark';
        mark.textContent = item.hit;
        snippet.append(mark, document.createTextNode(item.after));
        const pageLabel = document.createElement('span');
        pageLabel.className = 'pdf-find-page';
        pageLabel.textContent = `p.${item.page}`;
        btn.append(snippet, pageLabel);
        btn.addEventListener('click', () => {
          goMatch(idx);
          // The keys go on from here, and a phone's keyboard gives way to the page.
          takeFocus(findNext, { preventScroll: true });
        });
        li.append(btn);
        fragment.append(li);
      });
      findList.append(fragment);
      findList.hidden = false;
    };

    let searchTick = 0;
    let composing = false;
    /** From a search of all the sites it goes to the words on the page `start`, without a list. */
    const runSearch = async (start?: number) => {
      const tick = ++searchTick;
      const query = findInput.value;
      if (!query.trim()) {
        if (!composing) renderMatches([], false);
        return;
      }
      if (!composing) findCount.textContent = '…';
      const pagesText = await pagesOfBook();
      if (signal.aborted || tick !== searchTick) return;
      if (!pagesText) {
        findCount.textContent = '—';
        return;
      }
      const { matches: found, truncated } = findInPages(pagesText, query, start ? Infinity : 200);
      if (!found.length && composing) return;
      renderMatches(found, truncated);
      if (!start || !found.length) return;
      // The reader may have gone on meanwhile, or come back to where they had read.
      const { top, bottom } = sheets[start - 1].element.getBoundingClientRect();
      if (bottom > edge && top < innerHeight) goMatch(firstMatch(found, start));
      else findList.hidden = true;
    };

    /** The results again, with the one that was chosen in their middle. */
    const showList = () => {
      findList.hidden = !findList.childElementCount;
      const chosen = findList.children[matchIndex] as HTMLElement | undefined;
      if (chosen) findList.scrollTop = chosen.offsetTop - findList.clientHeight / 2;
    };
    let opener: Element | null = null;
    const openFind = (focus = true) => {
      if (findBox.hidden) opener = document.activeElement;
      findBox.hidden = false;
      document.documentElement.dataset.finding = '';
      if (!focus) return;
      if (findInput.value && !findList.childElementCount) void runSearch();
      else void pagesOfBook();
      showList();
      findInput.focus({ preventScroll: true });
      findInput.select();
    };
    function clearFind() {
      const url = new URL(location.href);
      if (!url.searchParams.has('find')) return;
      url.searchParams.delete('find');
      history.replaceState(history.state, '', url);
    }
    /** The keys go back to where they were, and the window stays where it is. */
    const closeFind = () => {
      searchTick++;
      clearFind();
      forget();
      findInput.blur();
      findBox.hidden = true;
      delete document.documentElement.dataset.finding;
      takeFocus(opener, { preventScroll: true });
    };

    const words = new URLSearchParams(location.search).get('find');
    if (words?.trim()) {
      findInput.value = words;
      openFind(false);
      void runSearch(address(location.hash, sheets.length)?.page ?? 1);
    }
    findToggle.addEventListener('click', () => openFind(), { signal });
    findClose.addEventListener('click', closeFind, { signal });
    findInput.addEventListener(
      'compositionstart',
      () => {
        composing = true;
      },
      { signal },
    );
    findInput.addEventListener(
      'compositionend',
      () => {
        composing = false;
        void runSearch();
      },
      { signal },
    );
    findInput.addEventListener(
      'input',
      (event) => {
        if (event instanceof InputEvent && event.isComposing) composing = true;
        clearFind();
        void runSearch();
      },
      { signal },
    );
    findInput.addEventListener('click', showList, { signal });
    // Its list goes as the reader turns to something else. Safari gives no focus to a button that
    // is pressed, but to what it lies in, and the press is still to come.
    const leave = ({ type, target }: Event) => {
      const other = target as Node;
      if (findBox.contains(other) || (type === 'focusin' && other.contains(findBox))) return;
      findList.hidden = true;
    };
    document.addEventListener('pointerdown', leave, { signal });
    document.addEventListener('focusin', leave, { signal });
    findBox.addEventListener(
      'keydown',
      (event) => {
        if (ofInputMethod(event) || event.altKey || composing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeFind();
        }
      },
      { signal },
    );
    findInput.addEventListener(
      'keydown',
      (event) => {
        if (ofInputMethod(event) || event.altKey || composing) return;
        if (event.key === 'Enter' && matches.length) {
          event.preventDefault();
          stepMatch(event.shiftKey ? -1 : 1);
        }
      },
      { signal },
    );
    findPrev.addEventListener('click', () => stepMatch(-1), { signal });
    findNext.addEventListener('click', () => stepMatch(1), { signal });
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.defaultPrevented || document.querySelector('#site-search[open]')) return;
        if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'f') {
          // Pressed again in the field, it is for the browser's own search.
          if (document.activeElement === findInput) return;
          event.preventDefault();
          openFind();
        }
      },
      { signal },
    );
  }

  // Close the mobile contents drawer and dismiss any resume bar after jumping to a chapter.
  contents?.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('a')) return;
      hideResume();
      unfold();
    },
    { signal },
  );

  jump();
  current = held ?? row(innerHeight * 0.45)[0];
  void open();

  return () => {
    flushSave();
    delete document.documentElement.dataset.pdfPaper;
    delete document.documentElement.dataset.finding;
    clearTimeout(saveTimer);
    listeners.abort();
    close();
    size.disconnect();
    theme.disconnect();
    clearTimeout(later);
    cancelAnimationFrame(frame);
  };
});
