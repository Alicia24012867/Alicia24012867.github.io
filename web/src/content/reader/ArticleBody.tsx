import './reader.css';
import { useMemo, useRef, type ReactNode } from 'react';
import type { Article } from '../types';
import ArticleFigures from './ArticleFigures';
import ArticleToc from './ArticleToc';
import ContinueReading from './ContinueReading';
import FootnotePreview from './FootnotePreview';
import LinkPreview, { type LinkPreviewSource } from './LinkPreview';
import ListenPlayer from './ListenPlayer';
import HandwrittenSignature from '../../components/signature/HandwrittenSignature';
import EndStamp from '../../stamps/EndStamp';
import ArticleTags from '../ArticleTags';
import { pageName } from '../../config/sharing.mjs';
import type { Collection } from '../urls';
import PhotoViewer from './PhotoViewer';
import QuoteLinks from './QuoteLinks';
import ReadingProgress from './ReadingProgress';
import { useArticleReader } from './useArticleReader';

export default function ArticleBody({
  article,
  collection,
  eyebrow,
  label = 'Article content',
  previews,
  actions,
}: {
  article: Article;
  collection: Collection;
  /** Where it belongs, in the small capitals on pictures of quoted passages. */
  eyebrow: string;
  label?: string;
  /** Other documents whose links show a preview card. */
  previews?: LinkPreviewSource;
  /** What there is to say and to do once it is read, in a word each. */
  actions?: ReactNode;
}) {
  const bodyRef = useRef<HTMLElement>(null);
  // Keep enhanced DOM nodes intact if the parent renders again.
  const markup = useMemo(() => ({ __html: article.html }), [article.html]);
  useArticleReader(bodyRef, article);

  return (
    <div className="reading-layout">
      <ArticleToc headings={article.headings} bodyRef={bodyRef} minutes={article.readingMinutes} />
      <ContinueReading bodyRef={bodyRef} article={article} />
      <article
        ref={bodyRef}
        className="article-body"
        lang={article.lang}
        aria-label={label}
        dangerouslySetInnerHTML={markup}
      />
      <HandwrittenSignature />
      <footer className="reading-foot">
        <EndStamp path={pageName(collection, article.slug)} of={article} />
        <div>
          <ArticleTags article={article} collection={collection} />
          <div className="article-meta">{actions}</div>
        </div>
      </footer>
      <ArticleFigures key={article.slug} bodyRef={bodyRef} />
      <FootnotePreview bodyRef={bodyRef} slug={article.slug} />
      {previews && <LinkPreview bodyRef={bodyRef} slug={article.slug} source={previews} />}
      <PhotoViewer bodyRef={bodyRef} slug={article.slug} />
      <QuoteLinks bodyRef={bodyRef} article={article} eyebrow={eyebrow} />
      <ListenPlayer bodyRef={bodyRef} article={article} />
      <ReadingProgress bodyRef={bodyRef} />
    </div>
  );
}
