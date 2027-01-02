export const cjk = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}`;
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
export interface Wanted {
  strict: RegExp;
  loose: RegExp;
}

/** `RISC V` and `RISC-V` are the same words. */
const between = '(?: ?- ?| )';
const tokens = new RegExp(`(?:(?![${cjk}])[\\p{L}\\p{N}])+|[^ ]`, 'gu');
const latinWord = new RegExp(`^(?![${cjk}])[\\p{L}\\p{N}]`, 'u');

/**
 * A space or hyphen counts only between two words of letters. Beside Chinese, signs and brackets a
 * PDF has a space or not as its typesetter liked, and its readers type one or not as they like.
 */
export function wanted(query: string): Wanted | undefined {
  let strict = '';
  let loose = '';
  let former = false;
  const parts = readWords(query).text.match(tokens) ?? [];
  for (const [i, token] of parts.entries()) {
    const word = latinWord.test(token);
    if (token === '-' && former && latinWord.test(parts[i + 1] ?? '')) continue;
    const gap = !strict ? '' : word && former ? between : ' ?';
    const exact = token.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);
    strict += gap + exact;
    loose += gap + (/^\p{L}{3,}$/u.test(token) ? [...token].join('[ -]?') : exact);
    former = word;
  }
  if (!strict) return undefined;
  return { strict: new RegExp(`^${strict}$`, 'u'), loose: new RegExp(loose, 'gu') };
}

/** Where it stands in the source of a page: from and to of each match. */
export function matchesIn(
  { source, text, at }: PageWords,
  { strict, loose }: Wanted,
  inside = true,
) {
  const found: Span[] = [];
  loose.lastIndex = 0;
  for (let match = loose.exec(text); match; match = loose.exec(text)) {
    const from = at[match.index];
    const last = at[match.index + match[0].length - 1];
    const to = last + String.fromCodePoint(source.codePointAt(last)!).length;
    // In formulas CPI becomes "CP I", and some write RISCV. In small letters "a long" is not "along".
    const spaced = () =>
      !/\p{Ll}/u.test(source.slice(from, to)) &&
      !/\p{Lu}/u.test((source[from - 1] ?? '') + (source[to] ?? ''));
    if (strict.test(match[0]) || spaced()) {
      if (inside || fullMatch(source, from)) found.push([from, to]);
    } else loose.lastIndex = match.index + 1;
  }
  return found;
}

export type Span = [from: number, to: number];
export interface Query {
  phrase: Wanted;
  words: Wanted[];
}

const chinese = /\p{Script=Han}/u;
let segmenter: Intl.Segmenter | undefined;

function split(part: string) {
  if (!chinese.test(part) || !Intl.Segmenter) return [part];
  segmenter ??= new Intl.Segmenter('zh', { granularity: 'word' });
  return Array.from(segmenter.segment(part), (piece) => piece.segment);
}

export function queryOf(text: string): Query | undefined {
  const phrase = wanted(text);
  if (!phrase) return;
  const parts = readWords(text).text.match(/\p{Script=Han}+|[^\p{Script=Han}\s]+/gu) ?? [];
  const all = [...new Set(parts.flatMap(split).filter((part) => /[\p{L}\p{N}]/u.test(part)))];
  const long = all.filter((part) => [...part].length > 1);
  const words = all.length < 2 ? [] : long.length ? long : all;
  return { phrase, words: words.map((word) => wanted(word)!) };
}

export function fullMatch(source: string, from: number) {
  if (!from) return true;
  const first = String.fromCodePoint(source.codePointAt(from)!);
  const before = source.slice(Math.max(0, from - 2), from).match(/.$/u)?.[0] ?? '';
  return (
    !latinWord.test(first) ||
    !latinWord.test(before) ||
    (/\p{Ll}/u.test(before) && /\p{Lu}/u.test(first))
  );
}

export function wordMatches(page: PageWords, words: Wanted[], requireAll = false) {
  const matches = words.map((word) => matchesIn(page, word));
  if (requireAll && matches.some((list) => !list.length)) return [];
  const spans = matches.flat().sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const found: Span[] = [];
  for (const span of spans) {
    if (!found.length || span[0] >= found[found.length - 1][1]) found.push(span);
  }
  return found;
}

export function marksIn(source: string, query: Query | undefined) {
  if (!query || !source) return [];
  const page = readWords(source);
  const phrase = matchesIn(page, query.phrase);
  const full = (spans: Span[]) => spans.filter(([from]) => fullMatch(source, from));
  const direct = full(phrase);
  if (direct.length) return direct;
  const words = wordMatches(page, query.words);
  const separate = full(words);
  return separate.length ? separate : phrase.length ? phrase : words;
}
