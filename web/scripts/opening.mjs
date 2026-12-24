import fs from 'node:fs';
import path from 'node:path';
import { positions, strokes } from '../src/components/signature/signature-strokes.ts';

const styles = path.resolve(import.meta.dirname, '../src/styles');
const slicesFile = 'slices.css';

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
// A petal of a cherry, as components/petals/paint.ts draws it.
const petal =
  'M0 .5C.17 .41 .42 .13 .39-.17 .36-.4 .18-.53 .075-.49 .035-.47 .012-.43 0-.385-.012-.43-.035-.47-.075-.49-.18-.53-.36-.4-.39-.17-.42 .13-.17 .41 0 .5Z';
// WebKit shows nothing of a page, and moves nothing in it, while files are on their way and there is
// little to see. By its count an empty canvas of this size is enough, and lines and colours are not.
const enough = '<canvas width="64" height="64"></canvas>';
const opening =
  `<div class="opening" aria-hidden="true">${enough}` +
  `<svg class="opening-name" viewBox="-35 -650 2460 810"><g transform="scale(1 -1)">${name}</g></svg>` +
  `<svg class="opening-petal" viewBox="-.45 -.55 .9 1.1"><path d="${petal}"/></svg>` +
  '<p>Still on its way…</p></div>';

// Styles hold back the first picture of a page, in WebKit even those a script puts on, unless they
// are for print. These are, until they are there; src/pages.tsx draws the page once they all are,
// or cannot be had.
const putOn = `window.styled = Promise.all(
        [...document.querySelectorAll('link[data-style]')].map(
          (style) =>
            new Promise((done) => {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              link.crossOrigin = '';
              link.media = 'print';
              link.onload = link.onerror = () => {
                link.onload = null;
                link.media = 'all';
                done();
              };
              link.href = style.href;
              style.after(link);
            }),
        ),
      );`;

/**
 * Puts the opening into a page: a sky with the signature being written into it, there as soon as
 * the page's own HTML, while its styles and scripts are still on their way. Without scripts it
 * stays, with the page's words for that under the name. The rules of the font's Chinese slices,
 * by far the longest part of the styles, come in last, at leisure.
 */
export function openingHtml(html, { css, slices }) {
  const links = [...html.matchAll(/\n?[ \t]*<link rel="stylesheet" crossorigin href="([^"]+)">/g)];
  for (const [link] of links) html = html.replace(link, '');
  const head = [
    `<link rel="stylesheet" href="${slices}" media="print" onload="this.onload=null;this.media='all'" />`,
    ...links.map(
      ([, href]) => `<link rel="preload" as="style" crossorigin href="${href}" data-style />`,
    ),
    ...(links.length ? [`<script data-opening>\n      ${putOn}\n    </script>`] : []),
    `<style data-opening>${css}</style>`,
  ];
  const root = '<div id="root"></div>';
  if (!html.includes(root)) throw new Error('A page has no place for its opening');
  return html
    .replace('</head>', () => `  ${head.join('\n    ')}\n  </head>`)
    .replace(root, () => `${root}\n    ${opening}`);
}

export function openingPlugin() {
  let base = '/';
  let building = false;
  return {
    name: 'site-opening',
    configResolved(config) {
      base = config.base;
      building = config.command === 'build';
    },
    buildStart() {
      if (!building) return;
      const source = smaller(fs.readFileSync(path.join(styles, slicesFile), 'utf8'));
      this.emitFile({ type: 'asset', name: slicesFile, source });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle, path: page }) {
        if (page.startsWith('/admin/')) return html;
        const slices = bundle
          ? Object.values(bundle).find(({ names }) => names?.includes(slicesFile))?.fileName
          : `@fs${path.join(styles, slicesFile)}`;
        if (!slices) throw new Error(`The build has no ${slicesFile}`);
        const css = smaller(fs.readFileSync(path.join(styles, 'opening.css'), 'utf8'));
        return openingHtml(html, { css, slices: base + slices });
      },
    },
  };
}
