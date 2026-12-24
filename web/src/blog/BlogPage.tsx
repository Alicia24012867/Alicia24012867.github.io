import type { ReactNode } from 'react';
import Icon from '../components/Icon';
import SiteLayout from '../components/layout/SiteLayout';
import ArticleLoading from '../content/ArticleLoading';
import ReadingPage from '../content/ReadingPage';
import { sortFromSearch } from '../content/sort';
import type { ArticleSummary } from '../content/types';
import { listingUrl, queryFromSearch } from '../content/urls';

export const BlogLayout = (page: { reading: boolean; children: ReactNode }) => (
  <SiteLayout section="blog" {...page} />
);

export const PostLoading = (post: { summary: ArticleSummary; failed: boolean }) => (
  <ArticleLoading section="blog" {...post} />
);

export const PostAlone = ({ children }: { children: ReactNode }) => (
  <ReadingPage heading={children} />
);

/** At an address that no post has. */
export function PostMissing() {
  const { search } = window.location;
  return (
    <PostAlone>
      <div className="journal-empty missing-article">
        <Icon name="cloud" />
        <p className="eyebrow">Page not found</p>
        <h1>This post is not here yet.</h1>
        <p>It may have moved or may still be a draft.</p>
        <a
          className="button button-primary"
          href={listingUrl('blog', queryFromSearch(search), sortFromSearch(search))}
        >
          Back to all posts
          <Icon name="arrow" />
        </a>
      </div>
    </PostAlone>
  );
}
