import { marksIn, queryOf, readWords, matchesIn, type PageWords } from '../search/words.ts';
import type { ArticleSummary } from './types';

/** Up to how many entries a list has no tools. */
export const shortList = 8;

interface Excerpt {
  text: string;
  /** Where the match lies in `text`. */
  match: [number, number];
  /** Whether the body goes on before and after the excerpt. */
  before: boolean;
  after: boolean;
}

const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;
const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;

/**
 * A stretch of `body` around the first match of the query, to show why a document matched.
 * Where the text has spaces, its ends fall between words.
 */
export function excerptOf(
  body: string,
  query: string,
  { before = 24, after = 140 } = {},
): Excerpt | undefined {
  const span = marksIn(body, queryOf(query))[0];
  if (!span) return undefined;
  let start = Math.max(0, span[0] - before);
  let end = Math.min(body.length, span[1] + after);
  const space = body.indexOf(' ', start);
  if (start > 0 && space >= 0 && space < span[0] && space - start < 16) start = space + 1;
  const lastSpace = body.lastIndexOf(' ', end);
  if (end < body.length && lastSpace > span[1] && end - lastSpace < 16) end = lastSpace;
  if (isLowSurrogate(body.charCodeAt(start))) start++;
  if (end < body.length && isHighSurrogate(body.charCodeAt(end - 1))) end--;
  return {
    text: body.slice(start, end),
    match: [span[0] - start, span[1] - start],
    before: start > 0,
    after: end < body.length,
  };
}

/** A document's full text, if the index has it; inherited names are never documents. */
export const bodyLookup =
  (bodyText: Readonly<Record<string, string>>) =>
  (slug: string): string =>
    Object.hasOwn(bodyText, slug) ? bodyText[slug] : '';

/** Build once per collection, then reuse slug lookups, groups, and search strings. */
export function createContentIndex(
  articles: ArticleSummary[],
  groupOf: (article: ArticleSummary) => string,
  labels: ReadonlyMap<string, string>,
  bodyText: Readonly<Record<string, string>> = {},
) {
  const bySlug = new Map<string, ArticleSummary>();
  const groups = new Map<string, ArticleSummary[]>();

  for (const article of articles) {
    bySlug.set(article.slug, article);
    const group = groupOf(article);
    const entries = groups.get(group);
    if (entries) entries.push(article);
    else groups.set(group, [article]);
  }

  return {
    bySlug,
    groups,
    filter: createContentFilter(groups, labels, bodyText),
  };
}

/** Attach independent search state to existing groups without rebuilding the catalog. */
export function createContentFilter(
  groups: ReadonlyMap<string, ArticleSummary[]>,
  labels: ReadonlyMap<string, string>,
  bodyText: Readonly<Record<string, string>> = {},
) {
  const search = new Map<string, PageWords[]>();
  const bodyOf = bodyLookup(bodyText);
  function fields(article: ArticleSummary, group: string) {
    let pages = search.get(article.slug);
    if (!pages) {
      pages = [
        article.title,
        article.description,
        ...article.tags,
        labels.get(group) ?? '',
        bodyOf(article.slug),
      ]
        .filter(Boolean)
        .map(readWords);
      search.set(article.slug, pages);
    }
    return pages;
  }

  let previous = '';
  let result = groups;
  return (text: string) => {
    const term = text.trim().toLowerCase();
    if (term === previous) return result;
    previous = term;
    const query = queryOf(term);
    if (!query) return (result = groups);
    for (const inside of [false, true]) {
      result = new Map(
        [...groups].map(([group, entries]) => [
          group,
          entries.filter((article) => {
            const pages = fields(article, group);
            const has = (word: typeof query.phrase) =>
              pages.some((page) => matchesIn(page, word, inside).length);
            return has(query.phrase) || (query.words.length && query.words.every(has));
          }),
        ]),
      );
      if ([...result.values()].some((entries) => entries.length)) break;
    }
    return result;
  };
}
