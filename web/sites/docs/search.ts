/** One match inside a PDF's per-page plain-text index, with surrounding words for context. */
export interface PdfMatch {
  /** 1-based page number. */
  page: number;
  /** Which of the matches on that page it is, from 0. */
  nth: number;
  before: string;
  hit: string;
  after: string;
}

const cjk = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}`;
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

/**
 * The words of a page as they are compared: without case or width, with plain quotes and dashes,
 * with one space for any whitespace, and with a word that a line has broken put together again.
 * So the index and the words that lie over the page (hits.ts) have the same matches.
 */
export interface PageWords {
  source: string;
  text: string;
  /** Where in the source each character of the text comes from. */
  at: number[];
}

const plain: Record<string, string> = {
  '‘': "'",
  '’': "'",
  '“': '"',
  '”': '"',
  '‐': '-',
  '‑': '-',
  '–': '-',
  '—': '-',
  '−': '-',
};

const brokenWord = /[A-Za-z](-[ \t]*\n+[ \t]*)(?=[a-z])/y;

export function readWords(source: string): PageWords {
  let text = '';
  const at: number[] = [];
  for (let index = 0; index < source.length; ) {
    const char = String.fromCodePoint(source.codePointAt(index)!);
    brokenWord.lastIndex = index - 1;
    const broken = char === '-' && index > 0 && brokenWord.exec(source);
    if (broken) {
      index += broken[1].length;
      continue;
    }
    const letters = /\s/.test(char)
      ? text.endsWith(' ')
        ? ''
        : ' '
      : (plain[char] ?? char.normalize('NFKC')).toLowerCase();
    text += letters;
    for (let i = 0; i < letters.length; i++) at.push(index);
    index += char.length;
  }
  return { source, text, at };
}

/** What a reader looks for: `strict` is how it may be set, `loose` lets formulas space its letters. */
interface Wanted {
  strict: RegExp;
  loose: RegExp;
}

const tokens = new RegExp(`(?:(?![${cjk}])[\\p{L}\\p{N}])+|[^ ]`, 'gu');
const latinWord = new RegExp(`^(?![${cjk}])[\\p{L}\\p{N}]`, 'u');

/**
 * A space counts only between two words of letters. Beside Chinese, signs and brackets a PDF has
 * one or not as its typesetter liked, and its readers type one or not as they like.
 */
export function wanted(query: string): Wanted | undefined {
  let strict = '';
  let loose = '';
  let former = false;
  for (const [token] of readWords(query).text.matchAll(tokens)) {
    const word = latinWord.test(token);
    const gap = !strict ? '' : word && former ? ' ' : ' ?';
    const exact = token.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);
    strict += gap + exact;
    loose += gap + (/^\p{L}{3,}$/u.test(token) ? [...token].join(' ?') : exact);
    former = word;
  }
  if (!strict) return undefined;
  return { strict: new RegExp(`^${strict}$`, 'u'), loose: new RegExp(loose, 'gu') };
}

/** Where it stands in the source of a page: from and to of each match. */
export function matchesIn({ source, text, at }: PageWords, { strict, loose }: Wanted) {
  const found: [from: number, to: number][] = [];
  loose.lastIndex = 0;
  for (let match = loose.exec(text); match; match = loose.exec(text)) {
    const from = at[match.index];
    const last = at[match.index + match[0].length - 1];
    const to = last + String.fromCodePoint(source.codePointAt(last)!).length;
    // In formulas CPI becomes "CP I". In small letters "a long" is not "along".
    const spaced = () =>
      !/\p{Ll}/u.test(source.slice(from, to)) &&
      !/\p{Lu}/u.test((source[from - 1] ?? '') + (source[to] ?? ''));
    if (strict.test(match[0]) || spaced()) found.push([from, to]);
    else loose.lastIndex = match.index + 1;
  }
  return found;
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
  const query = wanted(rawQuery);
  if (!query) return { matches, truncated: false };
  for (const [index, page] of pages.entries()) {
    const { source } = page;
    for (const [nth, [from, to]] of matchesIn(page, query).entries()) {
      if (matches.length >= limit) return { matches, truncated: true };
      const end = Math.min(source.length, to + 44);
      matches.push({
        page: index + 1,
        nth,
        before: lead(source, from),
        hit: source.slice(from, to),
        after: source.slice(to, end) + (end < source.length ? '…' : ''),
      });
    }
  }
  return { matches, truncated: false };
}
