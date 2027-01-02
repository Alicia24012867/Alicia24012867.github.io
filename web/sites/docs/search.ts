/** One match inside a PDF's per-page plain-text index, with surrounding words for context. */
export interface PdfMatch {
  /** 1-based page number. */
  page: number;
  before: string;
  hit: string;
  after: string;
}

const normalize = (text: string) => text.trim().replace(/\s+/g, ' ');

/**
 * Finds case-insensitive matches across all pages of a PDF, returning up to `limit` hits with
 * short contextual snippets. Works even when offscreen PDF.js text layers are evicted.
 */
export function findInPages(
  pages: readonly string[],
  rawQuery: string,
  limit = 200,
): { matches: PdfMatch[]; truncated: boolean } {
  const query = normalize(rawQuery);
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
