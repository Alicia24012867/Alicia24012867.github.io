import { memo, useDeferredValue, useMemo } from 'react';
import { articleSections, blogIndex } from './catalog';
import { albumSlug } from '../config/album';
import OpenBook from './OpenBook';
import ArticleTags from '../content/ArticleTags';
import Icon from '../components/Icon';
import PetalSky from '../components/petals/PetalSky';
import { petals } from '../config/petals';
import Sky from '../sky/Sky';
import DrawnLine from '../lines/DrawnLine';
import type { ArticleSummary } from '../content/types';
import ArticleMeta from '../content/ArticleMeta';
import Marked from '../content/Marked';
import { articleUrl } from '../content/urls';
import { textLanguage } from '../content/language.mjs';
import { useListingQuery } from '../hooks/useListingQuery';
import {
  articleSortOptions,
  parseArticleSort,
  sortArticles,
  type ArticleSort,
} from '../content/sort';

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
      <a
        className="journal-read"
        href={articleUrl('blog', article.slug, query, sort)}
        aria-label={`Read: ${article.title}`}
      >
        <Icon name="arrow" />
      </a>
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

  return (
    <>
      <Sky className="page-sky over-clouds journal-hero">
        <PetalSky count={petals.inPageSky} />
        <div className="journal-width">
          <p className="eyebrow">
            <span /> ALICIA'S BLOG
          </p>
          <h1>
            Stories of <br className="journal-mobile-break" />
            discovery<span>.</span>
          </h1>
          <p className="journal-description">
            <span>Ideas from code, moments of understanding,</span>{' '}
            <span>and everyday memories worth keeping.</span>
          </p>
          <DrawnLine place="whisper" />
          <div className="journal-doodle" aria-hidden="true">
            <OpenBook />
            <i>thoughts, in the making</i>
          </div>
        </div>
      </Sky>
      <div className="journal-width journal-list-section">
        <div className="journal-list-heading">
          <div>
            <p className="eyebrow">THE NOTEBOOK</p>
            <h2 id="journal-list-title">
              <span>
                All <span className="brushed">posts</span>
              </span>
              <span className="article-count">{blogIndex.bySlug.size}</span>
            </h2>
          </div>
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
        {shelves.length > 0 && (
          <div className="journal-toolbar">
            {shelves.length > 1 && (
              <nav className="journal-section-nav" aria-label="Blog categories">
                {shelves.map(({ section, entries }) => (
                  <a key={section.id} href={section.href}>
                    {section.label} <small>{entries.length}</small>
                  </a>
                ))}
              </nav>
            )}
            <label className="article-sort">
              <span>Sort by</span>
              <span className="article-sort-field">
                {/* Named here too: a phone has no room for the words beside it. */}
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
              </span>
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
                  <div>
                    {section.english &&
                      section.english.toLowerCase() !== section.label.toLowerCase() && (
                        <p className="eyebrow">{section.english}</p>
                      )}
                    <h3 id={`shelf-${section.anchorId}`}>
                      {section.label}
                      <span className="article-count">{entries.length}</span>
                    </h3>
                  </div>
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
        <div className="journal-list-bottom">
          <span>✧</span> Every post brings a little more clarity.
        </div>
      </div>
    </>
  );
}
