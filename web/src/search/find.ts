import { addressOf } from '../config/sharing.mjs';
import type { Page, SearchIndex, Site } from './types.ts';
import { matchesIn, queryOf, readWords, type PageWords, type Query, type Wanted } from './words.ts';

const labels = { blog: 'Blog', wiki: 'Wiki', docs: 'Docs', home: 'Pages' };
const sites = Object.keys(labels) as Site[];
export type Texts = ReadonlyMap<string, readonly PageWords[]>;

export interface Result {
  site: Site;
  page: Page;
  fit: number;
  number?: number;
  heading?: string;
  excerpt?: string;
}

export interface Group {
  label: string;
  results: Result[];
}

export function hrefOf({ site, page, number }: Result, term: string, from: Site) {
  const path = site === 'home' ? page.path : '/' + (site === 'wiki' ? 'notes' : site) + page.path;
  const url = addressOf(path, from);
  if (!term || page.locked || site === 'home') return url;
  const find = '?find=' + encodeURIComponent(term);
  if (site === 'docs') return number ? url + 'read/' + find + '#page=' + number : url;
  return url + find;
}

function fieldsOf(page: Page) {
  const title = readWords(page.title);
  const tags = page.tags?.map(readWords) ?? [];
  const other = [
    ...tags,
    ...[page.about, page.section].flatMap((value) => (value ? [readWords(value)] : [])),
  ];
  const body = page.text ? readWords(page.text) : undefined;
  const metadata = [title, ...other];
  const headings =
    page.pdf?.headings.map(([level, number, title]) => ({
      level,
      number,
      title: readWords(title),
    })) ?? [];
  return { title, tags, other, body, metadata, headings };
}

// The same pages are read again with each letter and as each PDF arrives.
const cache = new WeakMap<Page, ReturnType<typeof fieldsOf>>();

function search(query: Query, inside: boolean) {
  const hits = (page: PageWords, word: Wanted) => matchesIn(page, word, inside);
  const has = (page: PageWords, word = query.phrase) => hits(page, word).length > 0;

  function headingOf(headings: ReturnType<typeof fieldsOf>['headings']) {
    let best;
    let rank = 3;
    for (const item of headings) {
      const first = hits(item.title, query.phrase)[0];
      if (!first) continue;
      const fit = item.level === 1 ? 0 : first[0] === 0 ? 1 : 2;
      if (fit < rank) {
        best = item;
        rank = fit;
      }
    }
    return best;
  }

  function pageOf(pages: readonly PageWords[], start: number, words?: Wanted[]) {
    let best;
    let most = 0;
    // Prefer the book to its table of contents.
    for (const [begin, end] of [
      [start, pages.length],
      [0, Math.min(start, pages.length)],
    ]) {
      for (let i = begin; i < end; i++) {
        const page = pages[i];
        const spans = words ? words.map((word) => hits(page, word)) : [hits(page, query.phrase)];
        if (spans.some((list) => !list.length)) continue;
        const found = { number: i + 1, excerpt: page.source };
        if (
          !words &&
          spans[0].some(([from]) => /\d+(?:\.\d+)+\s*$/u.test(page.source.slice(0, from)))
        )
          return found;
        const count = spans.reduce((sum, list) => sum + list.length, 0);
        if (count > most) {
          most = count;
          best = found;
        }
      }
      if (best) return best;
    }
  }

  function headingWithWords(headings: ReturnType<typeof fieldsOf>['headings'], words: Wanted[]) {
    let chapter: PageWords | undefined;
    for (const item of headings) {
      if (item.level === 1) chapter = undefined;
      const here = (word: Wanted) => has(item.title, word);
      if (words.some(here) && words.every((word) => here(word) || (chapter && has(chapter, word))))
        return item;
      if (item.level === 1) chapter = item.title;
    }
  }

  return (site: Site, page: Page, pages: readonly PageWords[]): Result | undefined => {
    let fields = cache.get(page);
    if (!fields) cache.set(page, (fields = fieldsOf(page)));
    const { title, tags, other, body, headings, metadata } = fields;
    const start = (headings[0]?.number ?? 1) - 1;
    const result = (fit: number, extra: Partial<Result> = {}): Result => ({
      site,
      page,
      fit: inside ? 6 : fit,
      ...extra,
    });
    // Who names a book looks for the book.
    const first = hits(title, query.phrase)[0];
    if (first) return result(first[0] === 0 ? 0 : 1);
    let named;
    if (tags.some((tag) => query.phrase.strict.test(tag.text))) named = 2;
    else if (other.some((field) => has(field))) named = 3;
    const heading = headingOf(headings);
    if (heading)
      return result(named ?? 3, { number: heading.number, heading: heading.title.source });
    const found = pageOf(pages, start);
    if (found) return result(named ?? 4, named === undefined ? found : { number: found.number });
    let alone;
    if (named !== undefined) alone = result(named);
    else if (body && has(body)) alone = result(4, { excerpt: body.source });
    if (!query.words.length || (!page.pdf && alone)) return alone;

    const missing = query.words.filter((word) => !metadata.some((field) => has(field, word)));
    const rest = missing.filter((word) => !body || !has(body, word));
    if (!alone && !rest.length)
      alone = result(5, missing.length && body ? { excerpt: body.source } : {});
    if (!page.pdf || query.words.every((word) => has(title, word))) return alone;

    // A book may be found by its name and still open at the passage that the reader wants.
    const words = rest.length ? rest : query.words;
    const item = headingWithWords(headings, words);
    if (item) return result(alone?.fit ?? 5, { number: item.number, heading: item.title.source });
    const together = pageOf(pages, start, words);
    if (!together) return alone;
    return result(alone?.fit ?? 5, named !== undefined ? { number: together.number } : together);
  };
}

export function find(index: SearchIndex, texts: Texts, term: string, from: Site): Group[] {
  const query = queryOf(term);
  if (!query) {
    const results = sites
      .filter((site) => site !== 'home')
      .flatMap((site) => (index[site] ?? []).map((page) => ({ site, page, fit: 0 })))
      .sort((a, b) => (b.page.date ?? '').localeCompare(a.page.date ?? ''))
      .slice(0, 5);
    return results.length ? [{ label: 'Lately', results }] : [];
  }
  for (const inside of [false, true]) {
    const match = search(query, inside);
    const groups = sites.flatMap((site) => {
      const results: Result[] = [];
      for (const page of index[site] ?? []) {
        const result = match(site, page, (page.pdf && texts.get(page.pdf.text)) ?? []);
        if (result) results.push(result);
      }
      results.sort((a, b) => a.fit - b.fit);
      return results.length ? [{ label: labels[site], results }] : [];
    });
    if (groups.length)
      return groups.sort(
        (a, b) =>
          a.results[0].fit - b.results[0].fit ||
          Number(b.results[0].site === from) - Number(a.results[0].site === from),
      );
  }
  return [];
}
