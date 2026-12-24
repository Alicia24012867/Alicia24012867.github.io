import ArticleHeader from './ArticleHeader';
import ReadingPage from './ReadingPage';
import type { ArticleSummary } from './types';

/** The page while a document and its reader load, or the way back when they could not. */
export default function ArticleLoading({
  summary,
  failed,
}: {
  summary: ArticleSummary;
  failed: boolean;
}) {
  return (
    <ReadingPage loading={!failed} heading={<ArticleHeader article={summary} metadata={false} />}>
      {failed ? (
        <div role="alert">
          <p>This page could not be loaded. Please try again.</p>
          <button className="button button-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      ) : (
        <p role="status">Loading article…</p>
      )}
    </ReadingPage>
  );
}
