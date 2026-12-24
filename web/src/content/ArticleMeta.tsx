import { profile } from '../config/profile';
import { fullDay } from './day';
import type { ArticleSummary } from './types';

const Day = ({ date }: { date: string }) => <time dateTime={date}>{fullDay(date)}</time>;

/** When a text was written and how long it is; who wrote it only where that was not Alicia. */
export default function ArticleMeta({ article }: { article: ArticleSummary }) {
  return (
    <div className="article-meta">
      <span className="article-date">
        <span className="visually-hidden">Posted on </span>
        <Day date={article.date} />
      </span>
      <span className="reading-time">{article.readingMinutes} min read</span>
      {article.updated && (
        <span className="article-date">
          Edited <Day date={article.updated} />
        </span>
      )}
      {article.author && !profile.fullName.startsWith(article.author) && (
        <span className="article-author">
          {article.email ? (
            <a href={'mailto:' + encodeURIComponent(article.email)}>{article.author}</a>
          ) : (
            article.author
          )}
        </span>
      )}
    </div>
  );
}
