import { formulaStyles } from './katex.mjs';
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
const whole = strokes[strokes.length - 1].end;
const name = strokes
  .map(
    ({ letter, start, end, d }) =>
      `<path pathLength="1" transform="translate(${positions[letter]})" style="--at:${start};--for:${+(end - start).toFixed(3)}" d="${d}"/>`,
  )
  .join('');

/** The pen paths of the signature, shared by the homepage opening and the waiting view. */
export const signatureSvg = `<svg viewBox="-35 -650 2460 810" style="--whole:${whole}" aria-hidden="true"><g transform="scale(1 -1)">${name}</g></svg>`;

// WebKit shows nothing of a page, and moves nothing in it, while files are on their way and there is
// little to see. By its count an empty canvas of this size is enough, and lines and colours are not.
const enough = '<canvas width="64" height="64"></canvas>';

/** The paper with the signature being written on it, shown while the homepage's site arrives. */
export const openingMarkup =
  `<div class="opening" aria-hidden="true">${enough}` +
  signatureSvg.replace('<svg ', '<svg class="opening-name" ') +
  '<p>Still on its way…</p></div>';

/** Astro names the styles of the album and of locked posts on every page of the same route. */
const unused = (href, html) =>
  /^\/assets\/album-/.test(href) && !/AlbumPostReader|<meta name="locked-article"/.test(html);

/** Keep the cascade in link order and let the signature paint before the rest of the page. */
export function pageStyles(html, read) {
  const link = /<link rel="stylesheet" href="(\/assets\/[\w.-]+\.css)">/g;
  const sheets = [...html.matchAll(link)];
  if (!sheets.length) return html;
  const css = sheets
    .filter(([, href]) => !unused(href, html))
    .map(([, href]) => {
      const sheet = read(href);
      return /^\/assets\/katex\.min(?:\.[\w-]+)?\.css$/.test(href)
        ? formulaStyles(sheet, html)
        : sheet;
    })
    .join('\n');
  if (/<\/style|@import/i.test(css)) throw new Error('Unsafe inline stylesheet');
  // A quoted data URL can itself contain url() inside an SVG.
  for (const [, , url] of css.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gis))
    if (!/^(?:\/|https?:|data:)/i.test(url)) throw new Error('Relative URL in inline stylesheet');

  const style = `<style data-page>${css}</style>`;
  if (html.includes(openingMarkup))
    return html.replace(link, '').replace(openingMarkup, () => openingMarkup + style);
  return html.replace(link, (tag, href, at) => (at === sheets[0].index ? style : ''));
}

export function pageScripts(html) {
  const scripts = new Set();
  const islands = new Set();
  for (const [tag] of html.matchAll(/<script\b[^>]* type="module"[^>]*>/g)) {
    const src = tag.match(/ src="([^"]+)"/)?.[1];
    if (src) scripts.add(src);
  }
  for (const [tag] of html.matchAll(/<astro-island\b[^>]* client="load"[^>]*>/g))
    for (const [, src] of tag.matchAll(/ (?:component|renderer)-url="([^"]+)"/g)) islands.add(src);
  return { scripts, islands };
}

/** The browser already sees the entry scripts. Name their static imports after the text. */
export function preloadModules(html, imports) {
  const { scripts, islands } = pageScripts(html);
  const modules = new Set([...scripts, ...islands]);
  for (const src of modules) {
    if (!imports.has(src)) throw new Error(`Unknown module: ${src}`);
    for (const dependency of imports.get(src)) modules.add(dependency);
  }
  const links = [...modules]
    .filter((src) => !scripts.has(src))
    .map((src) => `<link rel="modulepreload" crossorigin href="${src}">`)
    .join('');
  return html.replace('</body>', () => links + '</body>');
}

const ownFile = /\shref="\/(?!\/)[^"?#]*\.[a-z0-9]+(?:[?#][^"]*)?"/i;
/**
 * Pages are fetched ahead as their links come into view (`prefetch` in site.mjs). A link to a file,
 * such as a photo at its full size, waits until a pointer is on it, and the browser opens it: the
 * router would fetch it only to find out that it is no page.
 */
export const filesOnHover = (html) =>
  html.replace(/<a\b[^>]*>/g, (tag) =>
    ownFile.test(tag) && !tag.includes('data-astro-prefetch')
      ? tag.replace('<a', '<a data-astro-reload data-astro-prefetch="hover"')
      : tag,
  );
