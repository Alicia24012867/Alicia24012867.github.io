import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { siteInk, useInk, type Ink } from './ink';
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
  const id = placeId(number, y);
  let mark = document.getElementById(id);
  if (!mark) {
    mark = document.createElement('span');
    mark.id = id;
    mark.className = 'pdf-place';
    mark.style.top = (100 * (y! - box.top)) / box.height + '%';
    element.append(mark);
  }
  return mark;
}

/** Draws the pages that are near, the nearest first, and lays their words and links over them. */
export class Sheets {
  private near = new Set<Sheet>();
  private working = false;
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

  constructor(
    sheets: Sheet[],
    pdf: PDFDocumentProxy,
    library: Engine,
    /** Told of each page before it is drawn and as its picture appears. */
    begins: (sheet: Sheet) => void,
    shown: (sheet: Sheet) => void,
  ) {
    this.sheets = sheets;
    this.pdf = pdf;
    this.library = library;
    this.begins = begins;
    this.shown = shown;
    const of = new Map(sheets.map((sheet) => [sheet.element as Element, sheet]));
    this.watcher = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const sheet = of.get(target)!;
          if (isIntersecting) this.near.add(sheet);
          else {
            this.near.delete(sheet);
            sheet.element.querySelector('canvas')?.remove();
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
    clearTimeout(this.idle);
  }

  /** What is out of date or missing, nearest to the middle of the window first. */
  private next() {
    const middle = innerHeight / 2;
    const wanted = [...this.near].filter((sheet) => sheet.drawn !== this.wish(sheet));
    const away = ({ element }: Sheet) => {
      const { top, bottom } = element.getBoundingClientRect();
      return Math.max(top - middle, middle - bottom, 0);
    };
    return wanted.sort((a, b) => away(a) - away(b))[0];
  }

  private scale({ element, box }: Sheet) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    // On a phone two fingers enlarge the whole window, and what is seen of it sharpens after that.
    const seen = visualViewport;
    const closer = seen && seen.scale > 1.05 ? Math.min(4, seen.scale) : 1;
    const { top, bottom } = element.getBoundingClientRect();
    const inside = seen && bottom > seen.offsetTop && top < seen.offsetTop + seen.height;
    const sharp = devicePixelRatio * (inside ? closer : 1);
    const pixels = Math.min(sharp, Math.sqrt(mostPixels / Math.max(1, width * height)));
    return { width, height, pixels, points: width / box.width };
  }

  private wish(sheet: Sheet) {
    const { width, pixels } = this.scale(sheet);
    return [width, pixels.toFixed(2), document.documentElement.dataset.theme].join(' ');
  }

  draw = async () => {
    if (this.working) return;
    this.working = true;
    try {
      for (let sheet = this.next(); sheet && !this.closed; sheet = this.next()) {
        await this.picture(sheet);
        await this.words(sheet);
      }
    } finally {
      this.working = false;
    }
    if (!this.closed) this.rest();
  };

  private async picture(sheet: Sheet) {
    const wish = this.wish(sheet);
    const { width, height, pixels, points } = this.scale(sheet);
    sheet.drawn = wish;
    if (!width) return;
    this.begins(sheet);
    const page = await this.pdf.getPage(sheet.number);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    const scale = points * pixels;
    const viewport = page.getViewport({
      scale,
      offsetX: -sheet.box.left * scale,
      offsetY: -sheet.box.top * scale,
    });
    const site = this.siteInk();
    const ink = sheet.whole ? undefined : site;
    useInk(ink);
    try {
      const background = sheet.whole ? '#ffffff' : 'transparent';
      const operationsFilter = this.masks(ink);
      await page.render({ canvas, viewport, background, operationsFilter } as Parameters<
        PDFPageProxy['render']
      >[0]).promise;
    } catch (error) {
      if (this.closed) return;
      console.error(error);
    } finally {
      useInk(undefined);
    }
    if (this.closed || !this.near.has(sheet)) return;
    canvas.dataset.drawn = this.theme;
    const former = sheet.element.querySelector('canvas');
    if (former) former.replaceWith(canvas);
    else sheet.element.prepend(canvas);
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
    sheet.written = true;
    try {
      const page = await this.pdf.getPage(sheet.number);
      const viewport = page.getViewport({ scale: 1 });
      const words = document.createElement('div');
      words.className = 'pdf-words';
      words.style.setProperty('--left', String(-sheet.box.left));
      words.style.setProperty('--top', String(-sheet.box.top));
      await new this.library.TextLayer({
        textContentSource: page.streamTextContent(),
        container: words,
        viewport,
      }).render();
      for (const link of await page.getAnnotations()) {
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
      if (!this.closed) sheet.element.append(words);
    } catch (error) {
      if (!this.closed) console.error(error);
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
    if (!target?.[0]) return;
    const [ref, kind, ...numbers] = target as [unknown, { name: string }, ...number[]];
    const index = Number.isInteger(ref)
      ? (ref as number)
      : await this.pdf.getPageIndex(ref as Parameters<PDFDocumentProxy['getPageIndex']>[0]);
    const sheet = this.sheets[index];
    const up = { XYZ: numbers[1], FitH: numbers[0], FitBH: numbers[0], FitR: numbers[3] }[
      kind.name
    ];
    if (!sheet || up == null) return sheet && '#' + placeId(sheet.number);
    const { box, number } = sheet;
    const viewport = (await this.pdf.getPage(number)).getViewport({ scale: 1 });
    const y = Math.round(viewport.convertToViewportPoint(0, up)[1]);
    const low = y > box.top + 48 && y < box.top + box.height;
    return '#' + (low ? placeOn(sheet, y).id : placeId(number));
  }

  /** Once all is drawn, the words of every other page follow, for a search in the page. */
  private rest() {
    const all = this.sheets.length <= mostWords();
    const sheet = all && this.sheets.find(({ written }) => !written);
    clearTimeout(this.idle);
    if (!sheet) return;
    this.idle = window.setTimeout(async () => {
      if (this.working || this.closed) return;
      await this.words(sheet);
      if (!this.working && !this.closed) this.rest();
    }, 16);
  }
}
