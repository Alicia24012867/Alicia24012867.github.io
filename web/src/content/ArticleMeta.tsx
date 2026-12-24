import { profile } from '../config/profile';
import { fullDay } from './day';
import type { ArticleSummary } from './types';

const Day = ({ date }: { date: string }) => <time dateTime={date}>{fullDay(date)}</time>;

/** When a text was written and how long it is; who wrote it only where that was not Alicia. */
export default function ArticleMeta({
  article,
  readingTime = false,
  compact = false,
}: {
  article: ArticleSummary;
  readingTime?: boolean;
  /** In a list: the author and later changes are left to the text's own page. */
  compact?: boolean;
}) {
  return (
    <div className="article-meta">
      <span className="article-date">
        <span className="visually-hidden">Posted on </span>
        <Day date={article.date} />
      </span>
      {readingTime && <span className="reading-time">{article.readingMinutes} min read</span>}
      {!compact && article.updated && (
        <span className="article-date">
          Edited <Day date={article.updated} />
        </span>
      )}
      {!compact && article.author && !profile.fullName.startsWith(article.author) && (
        <span className="article-author">{article.author}</span>
      )}
    </div>
  );
}
