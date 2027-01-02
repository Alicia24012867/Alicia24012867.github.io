import {
  cjk,
  fullMatch,
  matchesIn,
  queryOf,
  wordMatches,
  type Query,
  type PageWords,
} from '../../src/search/words.ts';

/** One match inside a PDF's per-page plain-text index, with surrounding words for context. */
export interface PdfMatch {
  /** 1-based page number. */
  page: number;
  /** Which of the matches on that page it is, from 0. */
  nth: number;
  /** Whether it begins a word. */
  full: boolean;
  /** Whether it is one of the words, where the PDF has them nowhere together. */
  separate: boolean;
  before: string;
  hit: string;
  after: string;
}

const cjkChar = `[${cjk}（）《》「」『』【】、，。；：！？·—…]`;
const cjkWrap = new RegExp(`(${cjkChar})[ \\t]*\\n+[ \\t]*(${cjkChar})`, 'gu');
const latinHyphenWrap = /([A-Za-z])-[ \t]*\n+[ \t]*([a-z])/g;

/**
 * Joins raw PDF.js text items from one page into searchable prose: de-hyphenates Latin line wraps,
 * joins wrapped CJK words without inserting stray spaces, and collapses other whitespace.
 */
export function normalizePdfText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(latinHyphenWrap, '$1$2')
    .replace(cjkWrap, '$1$2')
    .replace(cjkWrap, '$1$2')
    .replace(/[ \t]*\n+[ \t]*/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** Steps cleanly through a circular list of matches, starting at 0 forward or last backward. */
export function stepMatchIndex(current: number, length: number, delta: 1 | -1): number {
  if (length <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : length - 1;
  return (((current + delta) % length) + length) % length;
}

/** The few words before a match, so that it is in sight in a narrow list as well: a Chinese
 *  character is as wide as two letters, and a word is not cut where there is another. */
function lead(source: string, end: number) {
  let start = end;
  for (let room = 12; start > 0; start--) {
    room -= source.charCodeAt(start - 1) > 0x2e7f ? 2 : 1;
    if (room < 0) break;
  }
  const cut = start > 0 && /^[\p{L}\p{N}]{2}/u.test(source.slice(start - 1, end));
  const words = source.slice(start, end);
  return (
    (start > 0 ? '…' : '') + (cut ? words.replace(/^[A-Za-z0-9]+(?=[^A-Za-z0-9])/, '') : words)
  );
}

/** What the list counts on a page, and what is marked on it (hits.ts). */
export function pdfSpans(page: PageWords, query: Query, separate: boolean) {
  return separate ? wordMatches(page, query.words, true) : matchesIn(page, query.phrase);
}

/** Where a search of all the sites begins in a PDF: at a whole word on that page or after it. */
export function firstMatch(matches: PdfMatch[], page: number) {
  const next = matches.findIndex((hit) => hit.page >= page && hit.full);
  if (next >= 0) return next;
  const first = matches.findIndex((hit) => hit.full);
  if (first >= 0) return first;
  const inside = matches.findIndex((hit) => hit.page >= page);
  return inside >= 0 ? inside : 0;
}

/**
 * Finds case-insensitive matches across all pages of a PDF, returning up to `limit` hits with
 * short contextual snippets. Works even when offscreen PDF.js text layers are evicted.
 */
export function findInPages(
  pages: readonly PageWords[],
  rawQuery: string,
  limit = 200,
): { matches: PdfMatch[]; truncated: boolean } {
  const matches: PdfMatch[] = [];
  const query = queryOf(rawQuery);
  if (!query) return { matches, truncated: false };
  for (const separate of [false, true]) {
    if (separate && (!query.words.length || matches.length)) break;
    for (const [index, page] of pages.entries()) {
      const { source } = page;
      for (const [nth, [from, to]] of pdfSpans(page, query, separate).entries()) {
        if (matches.length >= limit) return { matches, truncated: true };
        const end = Math.min(source.length, to + 44);
        matches.push({
          page: index + 1,
          nth,
          full: fullMatch(source, from),
          separate,
          before: lead(source, from),
          hit: source.slice(from, to),
          after: source.slice(to, end) + (end < source.length ? '…' : ''),
        });
      }
    }
  }
  return { matches, truncated: false };
}
