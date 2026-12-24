import type { ReactNode } from 'react';
import ArticleMeta from './ArticleMeta';
import Stamp from '../stamps/Stamp';
import { textLanguage } from './language.mjs';
import { tied } from './title';
import { articlePath, type Collection } from './urls';
import type { ArticleSummary } from './types';

/** Shared title layout, including the shell shown while a reader loads. */
export default function ArticleHeader({
  article,
  metadata = true,
  collection = 'blog',
  actions,
}: {
  article: ArticleSummary;
  metadata?: boolean;
  collection?: Collection;
  /** What can be done with the open document. */
  actions?: ReactNode;
}) {
  return (
    <header className="reading-header">
      {collection === 'blog' && (
        <Stamp path={articlePath(collection, article.slug)} of={article} large />
      )}
      <h1 className="article-title" lang={textLanguage(article.title)}>
        {tied(article.title)}
      </h1>
      <p className="reading-description" lang={textLanguage(article.description)}>
        {article.description}
      </p>
      {metadata && <ArticleMeta article={article} readingTime />}
      {actions && <div className="reading-actions">{actions}</div>}
    </header>
  );
}
