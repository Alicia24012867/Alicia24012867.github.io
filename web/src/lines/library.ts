import { lines } from '../config/lines';
import { drawLine, fitsRow, markOf, type Line, type Place } from './draw';
import { kai } from './kai';

const key = 'alicia-lines';

function seenLately(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(kept) ? kept.filter((mark) => typeof mark === 'string') : [];
  } catch {
    return [];
  }
}

/** The script face cut for a Chinese line, waited for a little so that it comes in its own hand. */
async function script({ text }: Line) {
  const mark = markOf(text);
  if (!kai.has(mark) || !('FontFace' in window)) return;
  const face = new FontFace('Fandol Kai', `url(/fonts/fandol-kai/${mark}.woff2) format('woff2')`);
  const loaded = face.load().then(
    () => void document.fonts.add(face),
    () => {},
  );
  await Promise.race([loaded, new Promise((done) => setTimeout(done, 1800))]);
}

/** Draws a line that fits its place, and remembers it so that it does not come back soon. */
export async function nextLine(place: Place): Promise<Line> {
  const { line, seen } = drawLine(lines, seenLately(), {
    fits: place === 'whisper' ? fitsRow : undefined,
  });
  try {
    localStorage.setItem(key, JSON.stringify(seen));
  } catch {
    // Without storage every draw is a fresh one.
  }
  if (line.chinese) await script(line);
  return line;
}
