import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import { siteInk, useInk, type Ink } from './ink.ts';
import { height } from './places.ts';
import type { Engine } from './pdf';

/** A page as it lies in the site's page. `box` is the part of it that is shown, in points. */
export interface Sheet {
  number: number;
  element: HTMLElement;
  whole: boolean;
  box: { left: number; top: number; width: number; height: number };
  /** The size and the theme of its picture. */
  drawn?: string;
  written?: boolean;
  page?: PDFPageProxy;
}

/** More pixels than these some phones do not give a canvas. */
const mostPixels = 16_000_000;
/** With more pages than these, only those that were near are found by a search in the page. The
 *  words of 70 pages take 130 MB in Safari, so on a phone it is always so. */
const mostWords = () => (matchMedia('(pointer: coarse) and (max-width: 700px)').matches ? 0 : 400);

export const placeId = (page: number, y?: number) => `page=${page}` + (y ? `&y=${y}` : '');

export function readSheets(place: HTMLElement): Sheet[] {
  return [...place.querySelectorAll<HTMLElement>('.pdf-page')].map((element, index) => {
    const [left, top, width, height] = element.dataset.box!.split(' ').map(Number);
    const whole = 'whole' in element.dataset;
    return { number: index + 1, element, whole, box: { left, top, width, height } };
  });
}

/** An element to go to on a page, `y` points from its top. */
export function placeOn({ number, element, box }: Sheet, y?: number) {
  if (!y || y <= box.top || y >= box.top + box.height) return element;
  const id = placeId(number, y);
  let mark = document.getElementById(id);
  if (!mark) {
    mark = document.createElement('span');
    mark.id = id;
    mark.className = 'pdf-place';
    mark.style.top = (100 * (y - box.top)) / box.height + '%';
    element.append(mark);
  }
  return mark;
}

/** Draws the pages that are near, the nearest first, and lays their words and links over them. */
export class Sheets {
  private near = new Set<Sheet>();
  private working = false;
  private writing = false;
  private render?: RenderTask;
  private painting?: Sheet;
  private all: boolean;
  private failed: () => void;
  private closed = false;
  private idle = 0;
  private ink?: Ink;
  private theme?: string;
  private watcher: IntersectionObserver;
  private sheets: Sheet[];
  private pdf: PDFDocumentProxy;
  private library: Engine;
  private begins: (sheet: Sheet) => void;
  private shown: (sheet: Sheet) => void;
  private wrote: (sheet: Sheet) => void;

  constructor(
    sheets: Sheet[],
    pdf: PDFDocumentProxy,
    library: Engine,
    /** Told of each page before it is drawn and as its picture appears. */
    begins: (sheet: Sheet) => void,
    shown: (sheet: Sheet) => void,
    failed: () => void,
    /** Told of each page as its words lie over it. */
    wrote: (sheet: Sheet) => void = () => {},
  ) {
    this.sheets = sheets;
    this.pdf = pdf;
    this.library = library;
    this.begins = begins;
    this.shown = shown;
    this.failed = failed;
    this.wrote = wrote;
    this.all = sheets.length <= mostWords();
    const of = new Map(sheets.map((sheet) => [sheet.element as Element, sheet]));
    this.watcher = new IntersectionObserver(
      (entries) => {
        if (this.closed) return;
        for (const { target, isIntersecting } of entries) {
          const sheet = of.get(target)!;
          if (isIntersecting) this.near.add(sheet);
          else {
            if (!this.near.delete(sheet) && !sheet.drawn && !sheet.written) continue;
            if (sheet === this.painting) this.render?.cancel();
            const canvas = sheet.element.querySelector('canvas');
            if (canvas) {
              canvas.remove();
              canvas.width = 0;
            }
            sheet.page?.cleanup();
            sheet.page = undefined;
            if (
              !this.all &&
              !sheet.element.contains(document.activeElement) &&
              !getSelection()?.containsNode(sheet.element, true)
            ) {
              sheet.element.querySelector('.pdf-words')?.remove();
              sheet.written = false;
            }
            sheet.drawn = undefined;
          }
        }
        this.draw();
      },
      { rootMargin: '150% 0px' },
    );
    for (const { element } of sheets) this.watcher.observe(element);
  }

  close() {
    this.closed = true;
    this.watcher.disconnect();
    this.render?.cancel();
    clearTimeout(this.idle);
  }

  /** What is out of date or missing, nearest to the middle of the window first. */
  private next(words = false) {
    const middle = innerHeight / 2;
    let best: Sheet | undefined;
    let distance = Infinity;
    for (const sheet of this.near) {
      if (words ? sheet.written : sheet.drawn === this.wish(sheet)) continue;
      const { top, bottom } = sheet.element.getBoundingClientRect();
      const away = Math.max(top - middle, middle - bottom, 0);
      if (away < distance) {
        best = sheet;
        distance = away;
      }
    }
    return best;
  }

  private scale({ element, box }: Sheet) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    // On a phone two fingers enlarge the whole window, and what is seen of it sharpens after that.
    const seen = visualViewport;
    const closer = seen && seen.scale > 1.05 ? Math.min(4, seen.scale) : 1;
    let sharp = devicePixelRatio;
    if (seen && closer > 1) {
      const { top, bottom } = element.getBoundingClientRect();
      if (bottom > seen.offsetTop && top < seen.offsetTop + seen.height) sharp *= closer;
    }
    const pixels = Math.min(sharp, Math.sqrt(mostPixels / Math.max(1, width * height)));
    return { width, height, pixels, points: width / box.width };
  }

  private originalPaper() {
    const data = document.documentElement?.dataset;
    return data?.theme === 'night' && data?.pdfPaper === 'original';
  }

  private wish(sheet: Sheet) {
    const { width, pixels } = this.scale(sheet);
    const theme = document.documentElement?.dataset?.theme ?? '';
    return [
      width,
      pixels.toFixed(2),
      sheet.whole ? '' : this.originalPaper() ? 'original' : theme,
    ].join(' ');
  }

  draw = async () => {
    if (this.working || this.closed) return;
    this.working = true;
    try {
      while (!this.closed) {
        const sheet = this.next();
        if (!sheet) break;
        this.painting = sheet;
        await this.picture(sheet);
      }
    } catch (error) {
      if (!this.closed) {
        console.error(error);
        this.failed();
      }
    } finally {
      this.painting = undefined;
      this.working = false;
    }
    this.rest();
  };

  private async picture(sheet: Sheet) {
    const wish = this.wish(sheet);
    const { width, height, pixels, points } = this.scale(sheet);
    if (!width || !height) {
      sheet.drawn = wish;
      return;
    }
    this.begins(sheet);
    const page = await this.pdf.getPage(sheet.number);
    if (this.closed || !this.near.has(sheet) || wish !== this.wish(sheet)) return;
    sheet.page = page;
    const canvas = document.createElement('canvas');
    canvas.ariaHidden = 'true';
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    const scale = points * pixels;
    const viewport = page.getViewport({
      scale,
      offsetX: -sheet.box.left * scale,
      offsetY: -sheet.box.top * scale,
    });
    const raw = sheet.whole || this.originalPaper();
    const ink = raw ? undefined : this.siteInk();
    useInk(ink);
    try {
      const background = raw ? '#ffffff' : 'transparent';
      const operationsFilter = this.masks(ink);
      this.render = page.render({ canvas, viewport, background, operationsFilter } as Parameters<
        PDFPageProxy['render']
      >[0]);
      await this.render.promise;
    } catch (error) {
      canvas.width = 0;
      if (this.closed || error instanceof this.library.RenderingCancelledException) return;
      throw error;
    } finally {
      this.render = undefined;
      useInk(undefined);
    }
    if (this.closed || !this.near.has(sheet) || wish !== this.wish(sheet)) {
      canvas.width = 0;
      return;
    }
    if (ink) canvas.dataset.drawn = this.theme;
    else if (!sheet.whole) canvas.dataset.drawn = 'day';
    const former = sheet.element.querySelector('canvas');
    if (former) {
      former.replaceWith(canvas);
      former.width = 0;
    } else sheet.element.prepend(canvas);
    sheet.drawn = wish;
    this.shown(sheet);
  }

  private siteInk() {
    const root = document.documentElement;
    if (!this.ink || this.theme !== root.dataset.theme) {
      const style = getComputedStyle(root);
      this.theme = root.dataset.theme;
      this.ink = siteInk(
        this.theme === 'night',
        style.getPropertyValue('--ink').trim(),
        style.getPropertyValue('--page').trim(),
      );
    }
    return this.ink;
  }

  /** In a mask, black and white say how much is seen, so there they stay as they are. */
  private masks(ink: Ink | undefined) {
    const { OPS } = this.library;
    const groups: boolean[] = [];
    return (at: number, list: { fnArray: number[]; argsArray: { smask?: unknown }[][] }) => {
      const operation = list.fnArray[at];
      if (operation === OPS.beginGroup) groups.push(!!list.argsArray[at]?.[0]?.smask);
      else if (operation === OPS.endGroup) groups.pop();
      else return true;
      useInk(groups.includes(true) ? undefined : ink);
      return true;
    };
  }

  /** The words lie clear over their picture, to be marked, copied and found. */
  private async words(sheet: Sheet) {
    if (sheet.written) return;
    const page = await this.pdf.getPage(sheet.number);
    if (this.closed) return;
    try {
      const viewport = page.getViewport({ scale: 1, rotation: 0 });
      const words = document.createElement('div');
      words.className = 'pdf-words';
      const turn = {
        90: 'rotate(90deg) translateY(-100%)',
        180: 'rotate(180deg) translate(-100%, -100%)',
        270: 'rotate(270deg) translateX(-100%)',
      }[page.rotate];
      if (turn) words.style.transform = turn;
      words.style.setProperty('--left', String(-sheet.box.left));
      words.style.setProperty('--top', String(-sheet.box.top));
      await new this.library.TextLayer({
        textContentSource: page.streamTextContent(),
        container: words,
        viewport,
      }).render();
      for (const link of await page.getAnnotations()) {
        if (this.closed || (!this.all && !this.near.has(sheet))) return;
        if (link.subtype !== 'Link') continue;
        const href = link.url ?? (link.dest && (await this.address(link.dest)));
        if (!href) continue;
        const anchor = document.createElement('a');
        anchor.href = href;
        if (link.url) {
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
        }
        anchor.ariaLabel = link.overlaidText || (link.url ?? 'Page ' + /\d+/.exec(href)?.[0]);
        const [x1, y1] = viewport.convertToViewportPoint(link.rect[0], link.rect[1]);
        const [x2, y2] = viewport.convertToViewportPoint(link.rect[2], link.rect[3]);
        const share = (value: number, whole: number) => (100 * value) / whole + '%';
        anchor.style.left = share(Math.min(x1, x2), viewport.width);
        anchor.style.top = share(Math.min(y1, y2), viewport.height);
        anchor.style.width = share(Math.abs(x2 - x1), viewport.width);
        anchor.style.height = share(Math.abs(y2 - y1), viewport.height);
        words.append(anchor);
      }
      const end = document.createElement('div');
      end.className = 'pdf-end';
      words.append(end);
      if (!this.closed && (this.all || this.near.has(sheet))) {
        sheet.element.append(words);
        sheet.written = true;
        this.wrote(sheet);
      }
    } catch (error) {
      if (!this.closed) {
        console.error(error);
        sheet.written = true;
      }
    }
  }

  private addresses = new Map<string, Promise<string | undefined>>();

  /** A place in the same PDF, as an address in this page. */
  private address(dest: string | unknown[]) {
    const key = JSON.stringify(dest);
    let address = this.addresses.get(key);
    if (!address) this.addresses.set(key, (address = this.find(dest).catch(() => undefined)));
    return address;
  }

  private async find(dest: string | unknown[]) {
    const target = typeof dest === 'string' ? await this.pdf.getDestination(dest) : dest;
    if (target?.[0] == null || this.closed) return;
    const [ref, kind, ...numbers] = target as [unknown, { name: string }, ...number[]];
    const index = Number.isInteger(ref)
      ? (ref as number)
      : await this.pdf.getPageIndex(ref as Parameters<PDFDocumentProxy['getPageIndex']>[0]);
    const sheet = this.sheets[index];
    if (!sheet || this.closed) return;
    if (kind.name === 'Fit' || kind.name === 'FitB') return '#' + placeId(sheet.number);
    const viewport = (await this.pdf.getPage(sheet.number)).getViewport({ scale: 1 });
    if (this.closed) return;
    const y = height(viewport, kind.name, numbers, sheet.box);
    return '#' + placeOn(sheet, y).id;
  }

  /** Text and links may take many round trips to the worker. Never hold up a picture for them. */
  private rest() {
    if (this.closed || this.working || this.writing) return;
    clearTimeout(this.idle);
    this.idle = window.setTimeout(async () => {
      if (this.working || this.closed) return;
      const sheet = this.next(true) ?? (this.all && this.sheets.find(({ written }) => !written));
      if (!sheet) return;
      this.writing = true;
      try {
        await this.words(sheet);
      } catch (error) {
        if (!this.closed) {
          console.error(error);
          this.failed();
        }
      } finally {
        this.writing = false;
      }
      this.rest();
    }, 16);
  }
}
