/** One match inside a PDF's per-page plain-text index, with surrounding words for context. */
export interface PdfMatch {
  /** 1-based page number. */
  page: number;
  before: string;
  hit: string;
  after: string;
}

const cjkChar = String.raw`[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}（）《》「」『』【】、，。；：！？·—…]`;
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

const normalizeQuery = (text: string) => text.trim().replace(/\s+/g, ' ');

/** Steps cleanly through a circular list of matches, starting at 0 forward or last backward. */
export function stepMatchIndex(current: number, length: number, delta: 1 | -1): number {
  if (length <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : length - 1;
  return (((current + delta) % length) + length) % length;
}

/**
 * Finds case-insensitive matches across all pages of a PDF, returning up to `limit` hits with
 * short contextual snippets. Works even when offscreen PDF.js text layers are evicted.
 */
export function findInPages(
  pages: readonly string[],
  rawQuery: string,
  limit = 200,
): { matches: PdfMatch[]; truncated: boolean } {
  const query = normalizeQuery(rawQuery);
  if (!query) return { matches: [], truncated: false };
  const needle = query.toLowerCase();
  const matches: PdfMatch[] = [];
  let truncated = false;

  for (let index = 0; index < pages.length; index++) {
    const pageText = pages[index];
    if (!pageText) continue;
    const lower = pageText.toLowerCase();
    let offset = 0;
    while (offset <= lower.length - needle.length) {
      const at = lower.indexOf(needle, offset);
      if (at === -1) break;
      if (matches.length >= limit) {
        truncated = true;
        return { matches, truncated };
      }
      const end = at + needle.length;
      const startCtx = Math.max(0, at - 28);
      const endCtx = Math.min(pageText.length, end + 44);
      matches.push({
        page: index + 1,
        before: (startCtx > 0 ? '…' : '') + pageText.slice(startCtx, at),
        hit: pageText.slice(at, end),
        after: pageText.slice(end, endCtx) + (endCtx < pageText.length ? '…' : ''),
      });
      offset = Math.max(end, at + 1);
    }
  }
  return { matches, truncated };
}
