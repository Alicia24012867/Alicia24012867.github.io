import type { ReactNode } from 'react';
import { profile } from '../config/profile';
import { fullDay } from './day';
import type { ArticleSummary } from './types';

/**
 * When a text was written and how long it is; who wrote it only where that was not Alicia; and
 * what else there is to say or to press in a word.
 */
export default function ArticleMeta({
  article,
  children,
}: {
  article: ArticleSummary;
  children?: ReactNode;
}) {
  return (
    <div className="article-meta">
      <span>
        <span className="visually-hidden">Posted on </span>
        <time dateTime={article.date}>{fullDay(article.date)}</time>
      </span>
      {article.author && article.author !== profile.name && (
        <span>
          {article.email ? (
            <a href={'mailto:' + encodeURIComponent(article.email)}>{article.author}</a>
          ) : (
            article.author
          )}
        </span>
      )}
      <span>{article.readingMinutes} min read</span>
      {children && <div className="article-actions">{children}</div>}
    </div>
  );
}
