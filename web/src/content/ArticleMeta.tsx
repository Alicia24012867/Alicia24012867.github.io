import { blogSections } from '../config/sections.mjs';
import { collectionBase, type Collection } from './urls';
import type { ArticleSummary } from './types';

export default function ArticleMeta({
  article,
  showDetails = false,
  readingTime = showDetails,
  collection = 'blog',
  compact = false,
}: {
  article: ArticleSummary;
  showDetails?: boolean;
  readingTime?: boolean;
  collection?: Collection;
  /** Listings: dates and reading time only; the author is the same on every entry. */
  compact?: boolean;
}) {
  const section = showDetails ? blogSections.byId(article.section) : undefined;
  return (
    <div className="article-meta">
      {section && (
        <span className="article-section-mark">
          <a href={collectionBase[collection] + section.href}>{section.label}</a>
        </span>
      )}
      {!compact && article.author && <span className="article-author">{article.author}</span>}
      {!compact && article.email && (
        <span className="article-email">
          <a href={'mailto:' + encodeURIComponent(article.email)}>{article.email}</a>
        </span>
      )}
      <span className="article-date">
        Posted on{' '}
        <time dateTime={article.date} title={article.date}>
          {article.date.slice(0, 10)}
        </time>
      </span>
      {readingTime && (
        <>
          {!compact && (
            <span className="article-word-count">
              {article.wordCount.toLocaleString('en-US')}{' '}
              {article.wordCount === 1 ? 'word' : 'words'}
            </span>
          )}
          <span className="reading-time">{article.readingMinutes} min read</span>
        </>
      )}
      {article.updated && (
        <span className="article-date">
          Edited on{' '}
          <time dateTime={article.updated} title={article.updated}>
            {article.updated.slice(0, 10)}
          </time>
        </span>
      )}
    </div>
  );
}
