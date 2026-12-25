import type { LibraryLine } from '../config/lines.ts';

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

/** A short mark for a line, wherever it stands in the library; its script face is named by it. */
export function markOf(text: string) {
  let hash = 0x811c9dc5;
  for (const character of text) hash = Math.imul(hash ^ character.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(36);
}

/** How much of the library goes by before a line may come back. */
const share = 0.6;

const marked = (some: readonly LibraryLine[]) =>
  some.map(readLine).map((line) => ({ line, mark: markOf(line.text) }));

/**
 * One line of `library` at random, but none of those `seen` lately; for someone who has seen none,
 * one of `first`, if there are any. Returns it with the marks to remember, the latest first.
 */
export function drawLine(
  library: readonly LibraryLine[],
  seen: readonly string[] = [],
  random = Math.random,
  first: readonly LibraryLine[] = [],
) {
  const lines = marked(library);
  const here = new Set(lines.map(({ mark }) => mark));
  const lately = seen.filter((mark) => here.has(mark)).slice(0, Math.floor(lines.length * share));
  const fresh =
    lately.length || !first.length
      ? lines.filter(({ mark }) => !lately.includes(mark))
      : marked(first);
  const { line, mark } = fresh[Math.floor(random() * fresh.length)];
  const kept = [mark, ...seen.filter((other) => other !== mark)];
  return { line, seen: kept.slice(0, Math.floor(lines.length * share)) };
}
