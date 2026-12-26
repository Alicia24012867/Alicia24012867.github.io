import type { ReactNode } from 'react';
import ArticleMeta from './ArticleMeta';
import { textLanguage } from './language.mjs';
import { tied } from './title';
import type { ArticleSummary } from './types';

/** What a text begins with, also while its reader loads: a title, a sentence, and a line of facts. */
export default function ArticleHeader({
  article,
  metadata = true,
  actions,
}: {
  article: ArticleSummary;
  metadata?: boolean;
  /** What can be done with the open document, in a word each. */
  actions?: ReactNode;
}) {
  return (
    <header className="reading-header has-facts">
      <h1 className="article-title" lang={textLanguage(article.title)}>
        {tied(article.title)}
      </h1>
      <p className="reading-description" lang={textLanguage(article.description)}>
        {article.description}
      </p>
      {metadata && <ArticleMeta article={article}>{actions}</ArticleMeta>}
    </header>
  );
}
