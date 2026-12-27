import { useRef, type ReactNode } from 'react';
import HandwrittenSignature from '../../src/components/signature/HandwrittenSignature';
import { features } from '../../src/config/features';
import ArticleHeader from '../../src/content/ArticleHeader';
import ArticleLoading from '../../src/content/ArticleLoading';
import ReadingPage from '../../src/content/ReadingPage';
import LockedArticle from '../../src/content/locked/LockedArticle';
import { unlistedSummary } from '../../src/content/locked/unlisted';
import ArticleComments from '../../src/content/reader/ArticleComments';
import ListenButton from '../../src/content/reader/ListenButton';
import ShareButton from '../../src/content/reader/ShareButton';
import TextButton from '../../src/content/reader/TextButton';
import { sortFromSearch } from '../../src/content/sort';
import type { Article, ArticleSummary } from '../../src/content/types';
import { queryFromSearch } from '../../src/content/urls';
import { blogIndex } from './catalog';
import PageStats from './PageStats';
import { PostFooter, PostPager } from './PostPage';
import { ReadingTools } from './PostReader';

function OpenPost({ article }: { article: Article }) {
  const body = useRef<HTMLElement>(null);
  const query = queryFromSearch(window.location.search);
  const sort = sortFromSearch(window.location.search);
  return (
    <ReadingPage
      heading={
        <ArticleHeader
          article={article}
          actions={
            <>
              <ListenButton />
              <TextButton />
            </>
          }
        />
      }
    >
      <div className="reading-layout">
        <ReadingTools post={article} bodyRef={body} />
        <article
          ref={body}
          className="article-body"
          lang={article.lang}
          aria-label="Article content"
          dangerouslySetInnerHTML={{ __html: article.html }}
        />
        <HandwrittenSignature />
        <PostFooter
          post={article}
          actions={
            <>
              <ShareButton article={article} />
              {features.stats && <PageStats collection="blog" slug={article.slug} />}
            </>
          }
        />
      </div>
      <PostPager post={article} query={query} sort={sort} />
      {/* giscus comments are public on GitHub, so a locked post has them only from the blog API. */}
      {features.comments && <ArticleComments collection="blog" slug={article.slug} />}
    </ReadingPage>
  );
}

const loadReader = async () => ({ default: OpenPost });
const Alone = ({ children }: { children: ReactNode }) => <ReadingPage heading={children} />;
const Loading = (post: { summary: ArticleSummary; failed: boolean }) => (
  <ArticleLoading {...post} />
);

export default function LockedPost({ slug, math }: { slug: string; math: string }) {
  const summary = blogIndex.bySlug.get(slug) ?? unlistedSummary('blog', slug);
  if (!summary) return null;
  return (
    <LockedArticle
      summary={summary}
      section="blog"
      loadReader={loadReader}
      math={math}
      titleSuffix=" · Alicia’s Blog"
      Loading={Loading}
      Alone={Alone}
    />
  );
}
