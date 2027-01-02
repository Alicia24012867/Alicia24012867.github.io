import type { LibraryLine } from '../config/lines.ts';

/** A line of the library as it is set down, in its verses. */
export interface Line extends LibraryLine {
  verses: string[];
  chinese: boolean;
}

/** ` / ` in a text begins a new verse; after Chinese punctuation the space before it is left out. */
export const versesOf = (text: string) => text.split(/\s*\/\s*/);

export const readLine = (line: LibraryLine): Line => ({
  ...line,
  verses: versesOf(line.text),
  chinese: /[㐀-鿿]/.test(line.text),
});

/** A short mark for a line, wherever it stands in the library; its script face is named by it. */
export function markOf(text: string) {
  let hash = 0x811c9dc5;
  for (const character of text) hash = Math.imul(hash ^ character.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(36);
}

/** How much of the library goes by before a line may come back. */
const share = 0.6;

/**
 * One line of `library` at random, but none of those `seen` lately. Returns it with the marks to
 * remember, the latest first.
 */
export function drawLine(
  library: readonly LibraryLine[],
  seen: readonly string[] = [],
  random = Math.random,
) {
  const lines = library.map((line) => ({ line, mark: markOf(line.text) }));
  const here = new Set(lines.map(({ mark }) => mark));
  const room = Math.floor(lines.length * share);
  const lately = seen.filter((mark) => here.has(mark)).slice(0, room);
  const fresh = lines.filter(({ mark }) => !lately.includes(mark));
  const { line, mark } = fresh[Math.floor(random() * fresh.length)];
  const kept = [mark, ...lately.filter((other) => other !== mark)];
  return { line: readLine(line), seen: kept.slice(0, room) };
}
