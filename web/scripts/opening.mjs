import { positions, strokes } from '../src/components/signature/signature-strokes.ts';

/** Takes the comments and the spaces out of plain CSS. */
export const smaller = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,]) ?/g, '$1')
    .replace(/: /g, ':')
    .replaceAll(';}', '}')
    .trim();

// The signature under the posts, written with a finer pen: the way of the pen without the
// outlines of the letters, which are ten times as long.
const name = strokes
  .map(
    ({ letter, start, end, d }) =>
      `<path pathLength="1" transform="translate(${positions[letter]})" style="--at:${start};--for:${+(end - start).toFixed(3)}" d="${d}"/>`,
  )
  .join('');
// WebKit shows nothing of a page, and moves nothing in it, while files are on their way and there is
// little to see. By its count an empty canvas of this size is enough, and lines and colours are not.
const enough = '<canvas width="64" height="64"></canvas>';

/** The paper with the signature being written on it, shown while the homepage's site arrives. */
export const openingMarkup =
  `<div class="opening" aria-hidden="true">${enough}` +
  `<svg class="opening-name" viewBox="-35 -650 2460 810"><g transform="scale(1 -1)">${name}</g></svg>` +
  '<p>Still on its way…</p></div>';
