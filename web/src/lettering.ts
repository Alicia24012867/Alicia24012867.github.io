/** Sets text into lines for a canvas, as the browser does it on a page. */

/** Measures text at the size it is about to be drawn. */
export type Measure = (text: string) => number;

/** Chinese and Japanese characters, which stand upright and between which a line may break. */
export const cjk = /[⺀-〿぀-ヿ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]/;
// Punctuation that never begins a line, and punctuation that never ends one.
const closing = new Set([...'，。、；：！？）》」』】〕〉”’…—～·%,.;:!?)]}']);
const opening = new Set([...'（《「『【〔〈“‘([{']);

/**
 * The text cut where a line may break: after a space, and before or after a Chinese or
 * Japanese character, but never before closing punctuation or after opening punctuation.
 */
export function breakUnits(text: string) {
  const units: string[] = [];
  let unit = '';
  let previous = '';
  for (const char of text) {
    if (
      unit &&
      char !== ' ' &&
      !closing.has(char) &&
      !opening.has(previous) &&
      (previous === ' ' || cjk.test(char) || cjk.test(previous))
    ) {
      units.push(unit);
      unit = '';
    }
    unit += char;
    previous = char;
  }
  if (unit) units.push(unit);
  return units;
}

/** Lines no wider than `width`; a word wider than a whole line is cut where it must be. */
export function wrapLines(text: string, width: number, measure: Measure) {
  const lines: string[] = [];
  const fits = (line: string) => measure(line.trimEnd()) <= width;
  let line = '';
  for (const unit of breakUnits(text)) {
    if (fits(line + unit)) {
      line += unit;
      continue;
    }
    if (line) lines.push(line.trimEnd());
    line = '';
    for (const char of unit) {
      if (line && !fits(line + char)) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/** A line shortened until it ends in an ellipsis within `width`. */
export function ellipsize(line: string, width: number, measure: Measure) {
  const chars = Array.from(line);
  const shortened = () => chars.join('').replace(/[\s，。、；：,.;:]+$/, '') + '…';
  while (chars.length && measure(shortened()) > width) chars.pop();
  return shortened();
}

/** The line as it is when it fits in `width`, else shortened to an ellipsis. */
export const fitLine = (line: string, width: number, measure: Measure) =>
  measure(line) <= width ? line : ellipsize(line, width, measure);

/**
 * The largest of `sizes` at which `text` fits in the lines `room` allows at that size; at
 * the smallest, as many lines as there is room for, the last ending in an ellipsis.
 */
export function fitText(
  text: string,
  sizes: readonly number[],
  width: number,
  room: (size: number) => number,
  measureAt: (size: number) => Measure,
) {
  let size = sizes[0];
  let lines: string[] = [];
  for (size of sizes) {
    lines = wrapLines(text, width, measureAt(size));
    if (lines.length <= room(size)) return { size, lines };
  }
  const most = room(size);
  lines = lines.slice(0, most);
  lines[most - 1] = ellipsize(lines[most - 1], width, measureAt(size));
  return { size, lines };
}
