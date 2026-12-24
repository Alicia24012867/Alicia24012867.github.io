import { memo, useDeferredValue, useMemo } from 'react';
import { articleSections, blogIndex } from './catalog';
import OpenBook from './OpenBook';
import ArticleTags from '../content/ArticleTags';
import Icon from '../components/Icon';
import PageHead from '../components/layout/PageHead';
import Part from '../components/layout/Part';
import Stamp from '../stamps/Stamp';
import type { ArticleSummary } from '../content/types';
import { postDay } from '../content/day';
import Entry from '../content/Entry';
import { articlePath, articleUrl } from '../content/urls';
import { textLanguage } from '../content/language.mjs';
import { useListingQuery } from '../hooks/useListingQuery';
import {
  articleSortOptions,
  parseArticleSort,
  sortArticles,
  type ArticleSort,
} from '../content/sort';

/** Up to how many posts the list is without tools. */
const shortList = 8;

const JournalEntries = memo(function JournalEntries({
  entries,
  onTag,
  query,
  sort,
}: {
  entries: ArticleSummary[];
  onTag: (tag: string) => void;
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
          stamp={<Stamp path={articlePath('blog', article.slug)} of={article} />}
        >
          <time dateTime={article.date}>{postDay(article.date, now)}</time>
          {article.pin && <span>Pinned</span>}
          {article.locked && (
            <span>
              <Icon name="lock" /> Locked
            </span>
          )}
        </Entry>
      ))}
    </ol>
  );
});

export default function ArticleIndex() {
  const { query, setQuery, sort, setSort } = useListingQuery();
  const deferredQuery = useDeferredValue(query);
  const hasQuery = deferredQuery.trim().length > 0;
  const shelves = useMemo(() => {
    const groups = blogIndex.filter(deferredQuery);
    return articleSections.flatMap((section) => {
      const entries = groups.get(section.id);
      return entries?.length ? [{ section, entries: sortArticles(entries, sort) }] : [];
    });
  }, [deferredQuery, sort]);

  const clearQuery = () => setQuery('');
  // A short list needs no tools: they come with more posts, or with a search.
  const tools = blogIndex.bySlug.size > shortList || !!query || sort !== 'newest';

  return (
    <>
      <PageHead kind="Blog" title="Stories of discovery" drawing={<OpenBook />}>
        Ideas from code, moments of understanding, and everyday memories worth keeping.
      </PageHead>
      <div className="journal-list-section">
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
                onChange={(event) => setSort(parseArticleSort(event.target.value))}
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
                placeholder="Find a story…"
                value={query}
                lang={textLanguage(query)}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>
        )}
        <div className="article-results" aria-live="polite">
          {!shelves.length ? (
            <div className="journal-empty">
              <Icon name="cloud" />
              <h3>{hasQuery ? 'No posts found' : 'No posts yet'}</h3>
              <p>
                {hasQuery
                  ? 'Try another keyword or browse all categories.'
                  : 'Nothing here yet. A small question is enough to begin.'}
              </p>
              {hasQuery && (
                <button className="button button-primary" onClick={clearQuery}>
                  View all posts
                </button>
              )}
            </div>
          ) : (
            shelves.map(({ section, entries }) => (
              <Part
                key={section.id}
                id={section.anchorId}
                title={section.label}
                about={section.description && <p>{section.description}</p>}
              >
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
      </div>
    </>
  );
}
