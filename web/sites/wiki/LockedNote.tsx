import { useRef, type ReactNode } from 'react';
import LockedArticle from '../../src/content/locked/LockedArticle';
import { unlistedSummary } from '../../src/content/locked/unlisted';
import ReadingPage from '../../src/content/ReadingPage';
import type { Article, ArticleSummary } from '../../src/content/types';
import { noteIndex } from '../../src/notes/catalog';
import { NoteFooter, NotePage } from './NotePage';
import Reader from './Reader';

function OpenNote({ article }: { article: Article }) {
  const body = useRef<HTMLElement>(null);
  return (
    <NotePage note={article}>
      <div className="reading-layout">
        <Reader note={article} body={body} />
        <article
          ref={body}
          className="article-body"
          lang={article.lang}
          aria-label="Note content"
          dangerouslySetInnerHTML={{ __html: article.html }}
        />
        <NoteFooter note={article} backlinks={article.backlinks} />
      </div>
    </NotePage>
  );
}

const loadReader = async () => ({ default: OpenNote });
const Alone = ({ children }: { children: ReactNode }) => <ReadingPage heading={children} />;

function Loading({ summary, failed }: { summary: ArticleSummary; failed: boolean }) {
  return (
    <ReadingPage loading={!failed} heading={<h1 className="article-title">{summary.title}</h1>}>
      {failed ? (
        <div role="alert">
          <p>This note could not be loaded. Please try again.</p>
          <button className="button button-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      ) : (
        <p className="reading-loading" role="status">
          Loading…
        </p>
      )}
    </ReadingPage>
  );
}

export default function LockedNote({ slug, math }: { slug: string; math: string }) {
  const summary = noteIndex.bySlug.get(slug) ?? unlistedSummary('notes', slug);
  if (!summary) return null;
  return (
    <LockedArticle
      summary={summary}
      section="notes"
      loadReader={loadReader}
      math={math}
      titleSuffix=" · Alicia’s Wiki"
      Loading={Loading}
      Alone={Alone}
    />
  );
}
