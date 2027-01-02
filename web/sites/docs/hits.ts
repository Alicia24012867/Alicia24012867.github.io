import { queryOf, readWords } from '../../src/search/words';
import { pdfSpans } from './search';
import type { Sheet } from './sheets';

/** The nth match in the words that lie over a page. */
function rangeOver(words: Element, query: string, nth: number, separate: boolean) {
  const nodes: { node: Text; start: number }[] = [];
  let source = '';
  const walker = document.createTreeWalker(words, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Text) {
      nodes.push({ node, start: source.length });
      source += node.data;
    } else if (node.nodeName === 'BR') source += '\n';
  }
  const sought = queryOf(query);
  const match = sought && pdfSpans(readWords(source), sought, separate)[nth];
  if (!match) return undefined;
  const [from, to] = match;
  const range = document.createRange();
  for (const { node, start } of nodes) {
    const end = start + node.length;
    if (from >= start && from < end) range.setStart(node, from - start);
    if (to > start && to <= end) range.setEnd(node, to - start);
  }
  return range;
}

/** What a range covers, as one box for each of its lines. */
function linesOf(range: Range) {
  const lines: { left: number; top: number; right: number; bottom: number }[] = [];
  for (const { left, top, right, bottom } of range.getClientRects()) {
    if (right - left < 0.5 || bottom - top < 0.5) continue;
    const line = lines.at(-1);
    const middle = (top + bottom) / 2;
    if (line && middle > line.top && middle < line.bottom) {
      line.left = Math.min(line.left, left);
      line.top = Math.min(line.top, top);
      line.right = Math.max(line.right, right);
      line.bottom = Math.max(line.bottom, bottom);
    } else lines.push({ left, top, right, bottom });
  }
  return lines;
}

export const unmarkHits = (place: HTMLElement) =>
  place.querySelectorAll('.pdf-hit').forEach((hit) => hit.remove());

/** Marks the nth match on a page and tells where it is, if the words of the page are there. */
export function markHit({ element }: Sheet, query: string, nth: number, separate: boolean) {
  const words = element.querySelector('.pdf-words');
  const range = words && rangeOver(words, query, nth, separate);
  if (!range) return undefined;
  // A page far out of sight has no layout (read.css), and Safari makes none to measure it.
  element.style.contentVisibility = 'visible';
  const found = range.getBoundingClientRect();
  const lines = linesOf(range);
  element.style.contentVisibility = '';
  const page = element.getBoundingClientRect();
  const share = (value: number, whole: number) => (100 * value) / whole + '%';
  for (const { left, top, right, bottom } of lines) {
    const line = document.createElement('span');
    line.className = 'pdf-hit';
    line.style.left = share(left - page.left, page.width);
    line.style.top = share(top - page.top, page.height);
    line.style.width = share(right - left, page.width);
    line.style.height = share(bottom - top, page.height);
    element.append(line);
  }
  return found;
}
