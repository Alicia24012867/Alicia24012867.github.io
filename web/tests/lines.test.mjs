import test from 'node:test';
import assert from 'node:assert/strict';
import { lines } from '../src/config/lines.ts';
import { drawLine, markOf, readLine, versesOf } from '../src/lines/draw.ts';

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
    assert.ok(letters(`${line.by} ${line.from}`) <= 60, line.text);
  }
});

test('no line stands twice in the library, and none is mistaken for another', () => {
  assert.equal(new Set(library.map((line) => line.text)).size, library.length);
  assert.equal(new Set(library.map((line) => markOf(line.text))).size, library.length);
});

test('each line names its author and its work, and a Chinese one says what it means', () => {
  for (const { text, by, from, english, chinese } of library) {
    assert.ok(by && from, text);
    // The library quotes: what Alicia writes has its own place, on the blog.
    assert.notEqual(by, 'Alicia', text);
    assert.equal(Boolean(english), chinese, text);
    // Typewriter quotes would stand out in the display face.
    assert.doesNotMatch([text, by, from, english].join(' '), /['"]/, text);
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
    const next = drawLine(lines, seen, random);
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

test('what is remembered may be old, foreign or empty', () => {
  const [first, second] = ['One.', 'Two.'].map((text) => ({ text, by: 'Someone', from: 'A book' }));
  const next = drawLine([first, second], ['gone', markOf('One.')]);
  assert.equal(next.line.text, 'Two.');
  // What is no longer in the library is forgotten.
  assert.deepEqual(next.seen, [markOf('Two.')]);
  assert.equal(drawLine([first], [markOf('One.')]).line.text, 'One.');
  assert.ok(drawLine([first, second], []).line);
});
