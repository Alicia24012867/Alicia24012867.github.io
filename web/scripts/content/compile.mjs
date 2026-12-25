import path from 'node:path';
import { parseArticleSource } from './metadata.mjs';
import { renderMarkdown, restoreMath } from './markdown.mjs';
import { createReferenceResolver } from './references.mjs';
import {
  sanitizeArticleHtml,
  extractHeadings,
  decorateRichHtml,
  checkFigures,
  markQuotes,
} from './html.mjs';
import { measureArticle, plainText, proseLanguage, slugFromFile } from './text.mjs';

/** Formula placeholders as readable TeX between dollar signs, the way it was written. */
const texOnly = (html) =>
  html.replace(/<(span|div) data-math-index="\d+">([^<]*)<\/\1>/g, (_match, tag, tex) =>
    tag === 'div' ? ` $$${tex}$$ ` : `$${tex}$`,
  );

/** Build-time pipeline; no Markdown parser or sanitizer is shipped to the homepage. */
export function compileArticle(
  source,
  filename,
  resolveAsset = (file) => `../articles/${file}`,
  onArticleLink,
  { collection = 'blog', basePath = '/' } = {},
) {
  const parsed = parseArticleSource(source, filename);
  if (!parsed) return null;
  const { body, metadata } = parsed;
  const format = filename.toLowerCase().endsWith('.md') ? 'Markdown' : 'HTML';
  const rendered =
    format === 'Markdown' ? renderMarkdown(body) : { html: body, footnotes: '', mathHtml: [] };
  const resolveReference = createReferenceResolver(filename, resolveAsset, onArticleLink, {
    collection,
    basePath,
  });
  let html = sanitizeArticleHtml(rendered.html, resolveReference);
  const firstTitle = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const headingTitle = firstTitle ? plainText(firstTitle[1]) : '';
  const title =
    metadata.title || (firstTitle ? headingTitle : path.posix.basename(slugFromFile(filename)));
  if (firstTitle && headingTitle === title) html = html.replace(firstTitle[0], '');

  const footnotes = sanitizeArticleHtml(rendered.footnotes, resolveReference);
  const extracted = extractHeadings(html, footnotes);
  html = extracted.html;
  const paragraph = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || '';
  const description = metadata.description || plainText(paragraph).slice(0, 140);
  // Count the complete body before code controls and duplicated math markup are added.
  html += footnotes;
  checkFigures(html, filename);
  const { wordCount, readingMinutes } = measureArticle(html);
  const lang = metadata.lang || proseLanguage(html);
  html = restoreMath(decorateRichHtml(markQuotes(html, lang)), rendered.mathHtml);
  // Code keeps the page's English typesetting, so comments look the same in any article.
  if (lang !== 'en') html = html.replace(/<pre\b(?![^>]*\slang=)/g, '<pre lang="en"');

  return {
    ...metadata,
    slug: slugFromFile(filename),
    title,
    description,
    format,
    lang,
    readingMinutes,
    wordCount,
    html,
    hasMath: rendered.mathHtml.length > 0,
    headings: extracted.headings,
    // Search keeps the text's case for excerpts, and formulas as their TeX.
    searchText: plainText(texOnly(extracted.html + footnotes)),
  };
}
