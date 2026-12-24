import { memo, useDeferredValue, useMemo } from 'react';
import { articleSections, blogIndex } from './catalog';
import { albumSlug } from '../config/album';
import OpenBook from './OpenBook';
import ArticleTags from '../content/ArticleTags';
import Icon from '../components/Icon';
import PageHead from '../components/layout/PageHead';
import Stamp from '../stamps/Stamp';
import type { ArticleSummary } from '../content/types';
import ArticleMeta from '../content/ArticleMeta';
import Marked from '../content/Marked';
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

const monthOf = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The day a post was written, set large beside it as in a journal. */
function EntryDate({ date }: { date: string }) {
  const day = date.slice(0, 10);
  return (
    <p className="journal-entry-date">
      <span className="visually-hidden">Posted on </span>
      <time dateTime={date} title={date}>
        <strong>{Number(day.slice(8))}</strong> <span>{monthOf.format(Date.parse(day))}</span>
      </time>
    </p>
  );
}

function JournalEntry({
  article,
  onTag,
  query,
  sort,
}: {
  article: ArticleSummary;
  onTag: (tag: string) => void;
  query: string;
  sort: ArticleSort;
}) {
  return (
    <article className="journal-entry" data-arrive="">
      <EntryDate date={article.date} />
      <div className="journal-entry-content">
        <div className="journal-entry-marks">
          {article.pin && <span className="article-pin">Pinned</span>}
          {article.slug === albumSlug && !article.locked && (
            <a
              className="album-link"
              href={articleUrl('blog', article.slug, query, sort) + '#album'}
            >
              <Icon name="image" />
              Open album
            </a>
          )}
          {article.locked && (
            <span className="article-lock">
              <Icon name="lock" />
              Locked
            </span>
          )}
          {/* A locked post's length is sealed with it. */}
          <ArticleMeta article={article} readingTime={!article.locked} compact />
        </div>
        <h3 className="article-title">
          <a
            href={articleUrl('blog', article.slug, query, sort)}
            lang={textLanguage(article.title)}
          >
            <Marked text={article.title} query={query} />
          </a>
        </h3>
        {article.description && (
          <p lang={textLanguage(article.description)}>
            <Marked text={article.description} query={query} />
          </p>
        )}
        <ArticleTags article={article} onTag={onTag} />
      </div>
      <Stamp path={articlePath('blog', article.slug)} of={article} />
    </article>
  );
}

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
  return entries.map((article) => (
    <JournalEntry article={article} key={article.slug} onTag={onTag} query={query} sort={sort} />
  ));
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
      <div className="journal-width journal-list-section">
        {tools && (
          <div className="journal-toolbar">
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
              <section
                className="journal-shelf"
                id={section.anchorId}
                key={section.id}
                aria-labelledby={`shelf-${section.anchorId}`}
              >
                <div className="journal-shelf-heading">
                  <h2 className="part-title" id={`shelf-${section.anchorId}`}>
                    {section.label}
                  </h2>
                  {section.description && <p>{section.description}</p>}
                </div>
                <JournalEntries
                  entries={entries}
                  onTag={setQuery}
                  query={deferredQuery}
                  sort={sort}
                />
              </section>
            ))
          )}
        </div>
      </div>
    </>
  );
}
