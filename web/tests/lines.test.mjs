import test from 'node:test';
import assert from 'node:assert/strict';
import { lines } from '../src/config/lines.ts';
import { drawLine, fitsRow, markOf, readLine, versesOf } from '../src/lines/draw.ts';

const library = lines.map(readLine);
const letters = (text) => Array.from(text).length;

test('every line of the library fits the room kept for it', () => {
  assert.ok(library.length >= 5);
  for (const line of library) {
    assert.ok(
      line.verses.every((verse) => verse && verse === verse.trim()),
      line.text,
    );
    assert.ok(line.verses.length <= 2, 'more than two verses: ' + line.text);
    if (line.chinese) assert.ok(letters(line.verses.join('')) <= 20, line.text);
    else assert.ok(letters(line.text) <= 132, line.text);
    assert.ok(letters(line.english ?? '') <= 90, line.text);
    assert.ok(letters(`${line.by ?? ''} ${line.from ?? ''}`) <= 60, line.text);
  }
});

test('no line stands twice in the library, and none is mistaken for another', () => {
  assert.equal(new Set(library.map((line) => line.text)).size, library.length);
  assert.equal(new Set(library.map((line) => markOf(line.text))).size, library.length);
});

test('a line says who wrote it, and a Chinese one what it means', () => {
  for (const entry of lines) {
    const { text, by = '', from = '', english, chinese } = readLine(entry);
    assert.equal(Boolean(by), typeof entry !== 'string', text);
    assert.equal(Boolean(english), chinese, text);
    // Typewriter quotes would stand out in the display face.
    assert.doesNotMatch(text + by + from, /['"]/, text);
  }
});

test('a verse begins at each stroke, without the space of Chinese punctuation', () => {
  assert.deepEqual(versesOf('One line / and its second'), ['One line', 'and its second']);
  assert.deepEqual(versesOf('海上生明月，/ 天涯共此时。'), ['海上生明月，', '天涯共此时。']);
  assert.deepEqual(versesOf('One line'), ['One line']);
});

test('every line comes up in time, and none again before most of the others', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const drawn = [];
  let seen = [];
  for (let visit = 0; visit < library.length * 12; visit++) {
    const next = drawLine(lines, seen, { random });
    drawn.push(next.line.text);
    seen = next.seen;
  }
  assert.equal(new Set(drawn).size, library.length);
  const apart = Math.floor(library.length * 0.6);
  drawn.forEach((text, visit) => {
    const last = drawn.lastIndexOf(text, visit - 1);
    if (visit > 0 && last >= 0) assert.ok(visit - last > apart, `${text} after ${visit - last}`);
  });
  assert.ok(seen.length <= apart, 'the memory grows without end');
});

test('a place with little room draws from what fits it', () => {
  const short = library.filter(fitsRow);
  assert.ok(short.length >= 5, 'only ' + short.length + ' lines for the lists');
  let seen = [];
  const drawn = new Set();
  for (let visit = 0; visit < short.length * 8; visit++) {
    const next = drawLine(lines, seen, { fits: fitsRow });
    assert.ok(fitsRow(next.line), next.line.text);
    drawn.add(next.line.text);
    seen = next.seen;
  }
  assert.equal(drawn.size, short.length);
});

test('what is remembered may be old, foreign or empty', () => {
  const [first, second] = ['One.', 'Two.'];
  assert.equal(drawLine([first, second], ['gone', markOf('One.')]).line.text, 'Two.');
  assert.equal(drawLine([first], [markOf('One.')]).line.text, 'One.');
  assert.ok(drawLine([first, second], []).line);
});
