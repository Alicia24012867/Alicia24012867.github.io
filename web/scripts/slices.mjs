import fs from 'node:fs';
import path from 'node:path';
import { decodeHTML } from 'entities';
import sanitizeHtml from 'sanitize-html';
import { webRoot } from './content/paths.mjs';

const slices = fs.readFileSync(path.join(webRoot, 'src/styles/slices.css'), 'utf8');
const latin = fs.readFileSync(path.join(webRoot, 'src/styles/fonts.css'), 'utf8');
const rangesOf = (css) =>
  [...css.matchAll(/unicode-range:([^;}]+)/g)].flatMap(([, ranges]) =>
    ranges.split(',').map((range) => {
      const [from, to = from] = range.trim().slice(2).split('-');
      return [parseInt(from, 16), parseInt(to, 16)];
    }),
  );
const [sliced, held] = [slices, latin].map(rangesOf);
const among = (ranges, code) => ranges.some(([from, to]) => code >= from && code <= to);
/**
 * The characters of a text that only the slices hold, but for the quotes, which have a face,
 * and the arrow of a footnote, which the family lacks (reader.css).
 */
export const chinese = (text, extra = []) =>
  [...new Set(text)]
    .filter((character) => {
      const code = character.codePointAt(0);
      return character !== '↩' && !among(held, code) && among(sliced, code) && !among(extra, code);
    })
    .sort()
    .join('');

export function needsSlices(html, page, documents) {
  const text = sanitizeHtml(html, {
    allowedTags: ['span', 'div'],
    allowedAttributes: { '*': ['class'] },
    nonTextTags: ['head', 'script', 'style', 'template'],
    exclusiveFilter: ({ attribs }) => attribs.class?.split(/\s+/).includes('katex') || 'excludeTag',
  });
  const suggestions = page === '404.html' ? documents.map(({ title }) => title).join('') : '';
  const small = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].flatMap(([, css]) =>
    [...css.matchAll(/@font-face\s*\{[^}]*\/fonts\/words\/[^}]*}/g)].flatMap(([face]) =>
      rangesOf(face),
    ),
  );
  return chinese(decodeHTML(text) + suggestions, small).length > 0;
}
