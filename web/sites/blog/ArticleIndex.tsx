import { memo, useDeferredValue, useMemo } from 'react';
import { articleSections, blogIndex } from './catalog';
import ArticleTags from '../../src/content/ArticleTags';
import Icon from '../../src/components/Icon';
import Part from '../../src/components/layout/Part';
import type { ArticleSummary } from '../../src/content/types';
import { postDay } from '../../src/content/day';
import Entry from '../../src/content/Entry';
import { articleUrl } from '../../src/content/urls';
import { textLanguage } from '../../src/content/language.mjs';
import { useListingQuery } from '../../src/hooks/useListingQuery';
import {
  articleSortOptions,
  parseArticleSort,
  sortArticles,
  type ArticleSort,
} from '../../src/content/sort';
import { shortList } from '../../src/content/search';
import { openSearch } from '../../src/search/open';

const JournalEntries = memo(function JournalEntries({
  entries,
  onTag,
  query,
  sort,
}: {
  entries: ArticleSummary[];
  onTag?: (tag: string) => void;
  query: string;
  sort: ArticleSort;
}) {
  const now = new Date();
  return (
    <ol className="entries">
      {entries.map((article) => (
        <Entry
          key={article.slug}
          href={articleUrl('blog', article.slug, query, sort)}
          title={article.title}
          about={article.description}
          query={query}
          // Among them may be the word that was searched for.
          more={query && <ArticleTags article={article} onTag={onTag} />}
        >
          {article.pin && <span>Pinned</span>}
          {article.locked && <span>Locked</span>}
          <time dateTime={article.date}>{postDay(article.date, now)}</time>
        </Entry>
      ))}
    </ol>
  );
});

export function ArticleList({
  query = '',
  sort = 'newest',
  setQuery,
  setSort,
}: {
  query?: string;
  sort?: ArticleSort;
  setQuery?: (query: string) => void;
  setSort?: (sort: ArticleSort) => void;
}) {
  const deferredQuery = useDeferredValue(query);
  const hasQuery = deferredQuery.trim().length > 0;
  const shelves = useMemo(() => {
    const groups = blogIndex.filter(deferredQuery);
    return articleSections.flatMap((section) => {
      const entries = groups.get(section.id);
      return entries?.length ? [{ section, entries: sortArticles(entries, sort) }] : [];
    });
  }, [deferredQuery, sort]);

  // A short list needs no tools: they come with more posts, or with a search.
  const tools = blogIndex.bySlug.size > shortList || !!query || sort !== 'newest';

  return (
    <>
      {tools && (
        <div className="journal-toolbar page-width">
          {shelves.length > 1 && (
            <nav className="journal-section-nav" aria-label="Blog categories">
              {shelves.map(({ section }) => (
                <a key={section.id} href={section.href}>
                  {section.label}
                </a>
              ))}
            </nav>
          )}
          <label className="article-sort">
            <select
              aria-label="Sort by"
              value={sort}
              onChange={(event) => setSort?.(parseArticleSort(event.target.value))}
            >
              {articleSortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="article-search">
            <span className="visually-hidden">Search post titles, summaries, or tags</span>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search posts…"
              value={query}
              lang={textLanguage(query)}
              onChange={(event) => setQuery?.(event.target.value)}
            />
          </label>
        </div>
      )}
      <div aria-live="polite">
        {!shelves.length ? (
          <div className="journal-empty page-width">
            <h3>{hasQuery ? 'No posts found' : 'No posts yet'}</h3>
            <p>{hasQuery ? 'Try another keyword, or view all posts.' : 'Nothing here yet.'}</p>
            {hasQuery && (
              <>
                <button className="button button-primary" onClick={() => setQuery?.('')}>
                  View all posts
                </button>
                <button
                  type="button"
                  className="more-link"
                  onClick={() => openSearch(deferredQuery)}
                >
                  Search everywhere
                </button>
              </>
            )}
          </div>
        ) : (
          shelves.map(({ section, entries }) => (
            <Part key={section.id} id={section.anchorId} title={section.label}>
              <JournalEntries
                entries={entries}
                onTag={setQuery}
                query={deferredQuery}
                sort={sort}
              />
            </Part>
          ))
        )}
      </div>
    </>
  );
}

export default function ArticleIndex() {
  const { query, setQuery, sort, setSort } = useListingQuery();
  return <ArticleList query={query} sort={sort} setQuery={setQuery} setSort={setSort} />;
}
