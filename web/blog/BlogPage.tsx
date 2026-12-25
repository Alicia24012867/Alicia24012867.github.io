import type { ReactNode } from 'react';
import SideLayout from '../src/components/layout/SideLayout';
import { useBlossoms } from '../src/components/petals/useBlossoms';
import { features } from '../src/config/features';
import { feedFormats } from '../src/config/feeds.mjs';
import { wikiUrl } from '../src/config/sites.mjs';
import ArticleLoading from '../src/content/ArticleLoading';
import MissingDocument from '../src/content/MissingDocument';
import ReadingPage from '../src/content/ReadingPage';
import { sortFromSearch } from '../src/content/sort';
import type { ArticleSummary } from '../src/content/types';
import { listingUrl, queryFromSearch } from '../src/content/urls';
import DrawnLine from '../src/lines/DrawnLine';
import { blogIndex } from './catalog';
import SiteSearch from './SiteSearch';
import Subscribe from './Subscribe';

// Both feeds are named in the head of every page; one of them is enough for the eye.
const [feed] = feedFormats;

/** Around every page of the blog. A post closes with a line from the library. */
export function BlogLayout({ reading, children }: { reading: boolean; children: ReactNode }) {
  useBlossoms();
  const { search } = window.location;
  return (
    <SideLayout
      name="Blog"
      reading={reading}
      list={
        reading ? listingUrl('blog', queryFromSearch(search), sortFromSearch(search)) : undefined
      }
      tools={<SiteSearch />}
      links={
        <>
          <a href={wikiUrl}>Wiki</a>
          <a href={feed.path} type={feed.type} aria-label={`Subscribe via ${feed.label}`}>
            {feed.label}
          </a>
        </>
      }
      after={
        <>
          {features.subscriptions && <Subscribe />}
          {reading && <DrawnLine place="afterword" />}
        </>
      }
    >
      {children}
    </SideLayout>
  );
}

export const PostLoading = (post: { summary: ArticleSummary; failed: boolean }) => (
  <ArticleLoading {...post} />
);

export const PostAlone = ({ children }: { children: ReactNode }) => (
  <ReadingPage heading={children} />
);

export const PostMissing = () => (
  <MissingDocument
    collection="blog"
    bySlug={blogIndex.bySlug}
    title="There is no such post yet."
    all="All posts"
  />
);
