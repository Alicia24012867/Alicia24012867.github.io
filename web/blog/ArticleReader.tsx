import { lazy, Suspense, useEffect, useState } from 'react';
import { albumSlug, isAlbumHash } from '../src/config/album';
import { blogIndex } from './catalog';
import ArticleBody from '../src/content/reader/ArticleBody';
import type { LinkPreviewSource } from '../src/content/reader/LinkPreview';
import ListenButton from '../src/content/reader/ListenButton';
import ShareButton from '../src/content/reader/ShareButton';
import TextButton from '../src/content/reader/TextButton';
import ArticleComments from '../src/content/reader/ArticleComments';
import { features } from '../src/config/features';
import PageStats from './PageStats';
import ArticleHeader from '../src/content/ArticleHeader';
import ReadingPage from '../src/content/ReadingPage';
import Icon from '../src/components/Icon';
import type { Article } from '../src/content/types';
import { blogSections } from '../src/config/sections.mjs';
import { articleUrl, listingUrl, queryFromSearch } from '../src/content/urls';
import { textLanguage } from '../src/content/language.mjs';
import { fullDay } from '../src/content/day';
import { tied } from '../src/content/title';
import { sortFromSearch } from '../src/content/sort';

const MemoryAlbum = lazy(() => import('./MemoryAlbum'));

function useAlbumView(available: boolean) {
  const [open, setOpen] = useState(() => isAlbumHash(location.hash));
  useEffect(() => {
    if (!available) return;
    const update = () => {
      // The site-wide skip link moves focus within the current view.
      if (location.hash !== '#main') setOpen(isAlbumHash(location.hash));
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, [available]);
  return available && open;
}

const previews: LinkPreviewSource = {
  collection: 'blog',
  find: (slug) => blogIndex.bySlug.get(slug),
  section: (summary) => {
    const section = blogSections.byId(summary.section);
    return section.english || section.label;
  },
};

export default function ArticleReader({ article }: { article: Article }) {
  const album = article.slug === albumSlug && !article.locked;
  const open = useAlbumView(album);
  const query = queryFromSearch(window.location.search);
  const sort = sortFromSearch(window.location.search);
  const backUrl = listingUrl('blog', query, sort);
  const section = blogSections.byId(article.section);
  const inSection = blogIndex.groups.get(article.section) ?? [];
  const index = inSection.findIndex((item) => item.slug === article.slug);
  const newer = index > 0 ? inSection[index - 1] : undefined;
  const older = index >= 0 && index < inSection.length - 1 ? inSection[index + 1] : undefined;
  const eyebrow = `BLOG / ${(section.english || section.label).toUpperCase()}`;

  if (open)
    return (
      <Suspense fallback={<ReadingPage loading heading={article.title} />}>
        <MemoryAlbum article={article} backUrl={backUrl} />
      </Suspense>
    );

  return (
    <ReadingPage
      heading={
        <ArticleHeader
          article={article}
          actions={
            <>
              {album && <a href="#album">Open album</a>}
              <ListenButton />
              <TextButton />
            </>
          }
        />
      }
    >
      <ArticleBody
        article={article}
        collection="blog"
        eyebrow={eyebrow}
        previews={previews}
        actions={
          <>
            {article.updated && (
              <span>
                Edited <time dateTime={article.updated}>{fullDay(article.updated)}</time>
              </span>
            )}
            <ShareButton article={article} />
            {features.stats && <PageStats collection="blog" slug={article.slug} />}
          </>
        }
      />
      {(older || newer) && (
        <nav className="article-pager" aria-label={`More posts in ${section.label}`}>
          {older && (
            <a href={articleUrl('blog', older.slug, query, sort)}>
              <Icon name="arrow" className="back-arrow" />
              <span>
                <span className="visually-hidden">Previous post: </span>
                <span className="article-title" lang={textLanguage(older.title)}>
                  {tied(older.title)}
                </span>
              </span>
            </a>
          )}
          {newer && (
            <a className="pager-newer" href={articleUrl('blog', newer.slug, query, sort)}>
              <span>
                <span className="visually-hidden">Next post: </span>
                <span className="article-title" lang={textLanguage(newer.title)}>
                  {tied(newer.title)}
                </span>
              </span>
              <Icon name="arrow" />
            </a>
          )}
        </nav>
      )}
      {/* giscus comments are public on GitHub, so a locked post has them only from the blog API,
          which shows them to its readers alone. */}
      {(features.comments || !article.locked) && (
        <ArticleComments collection="blog" slug={article.slug} />
      )}
    </ReadingPage>
  );
}
