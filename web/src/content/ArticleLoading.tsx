import Waiting from '../Waiting.tsx';
import ArticleHeader from './ArticleHeader';
import ReadingPage from './ReadingPage';
import type { ArticleSummary } from './types';

/** A locked post while it opens, with a way to try again if it fails. */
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
        <Waiting label="Loading article" className="reading-layout" />
      )}
    </ReadingPage>
  );
}
