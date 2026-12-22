import type { LibraryLine } from '../config/lines.ts';

/** Under the home page's clouds, in the row under a title, or over the sea behind an article. */
export type Place = 'epigraph' | 'whisper' | 'afterword';

/** A line of the library as it is set down: its verses, and who wrote them, where it says so. */
export interface Line {
  text: string;
  verses: string[];
  by?: string;
  from?: string;
  english?: string;
  chinese: boolean;
}

/** ` / ` in a text begins a new verse; after Chinese punctuation the space before it is left out. */
export const versesOf = (text: string) => text.split(/\s*\/\s*/);

export function readLine(line: LibraryLine): Line {
  const { text, ...rest } = typeof line === 'string' ? { text: line } : line;
  return { text, verses: versesOf(text), chinese: /[㐀-鿿]/.test(text), ...rest };
}

/** Whether a line is short enough for the row under a list's title, which has no rendering either. */
export const fitsRow = ({ text, by = '', chinese }: Line) =>
  !chinese && text.length + by.length <= 69;

/** A short mark for a line, wherever it stands in the library; its script face is named by it. */
export function markOf(text: string) {
  let hash = 0x811c9dc5;
  for (const character of text) hash = Math.imul(hash ^ character.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(36);
}

/** How much of the library goes by before a line may come back. */
const share = 0.6;

/**
 * One line of `library` at random from those that `fit`, but none of those `seen` lately. Returns
 * it with the marks to remember, the latest first.
 */
export function drawLine(
  library: readonly LibraryLine[],
  seen: readonly string[] = [],
  {
    fits = () => true,
    random = Math.random,
  }: { fits?: (line: Line) => boolean; random?: () => number } = {},
) {
  const all = library.map(readLine);
  const lines = all.filter(fits).map((line) => ({ line, mark: markOf(line.text) }));
  const here = new Set(lines.map(({ mark }) => mark));
  const lately = seen.filter((mark) => here.has(mark)).slice(0, Math.floor(lines.length * share));
  const fresh = lines.filter(({ mark }) => !lately.includes(mark));
  const { line, mark } = fresh[Math.floor(random() * fresh.length)];
  const kept = [mark, ...seen.filter((other) => other !== mark)];
  return { line, seen: kept.slice(0, Math.floor(all.length * share)) };
}
