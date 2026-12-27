import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import Conversation from '../../src/comments/Conversation';
import { animateSignature } from '../../src/components/signature/HandwrittenSignature';
import { features } from '../../src/config/features';
import { blogSections } from '../../src/config/sections.mjs';
import ArticleFigures from '../../src/content/reader/ArticleFigures';
import ArticleToc from '../../src/content/reader/ArticleToc';
import BackToTop from '../../src/content/reader/BackToTop';
import ContinueReading from '../../src/content/reader/ContinueReading';
import FootnotePreview from '../../src/content/reader/FootnotePreview';
import LinkPreview, { type LinkPreviewSource } from '../../src/content/reader/LinkPreview';
import ListenButton from '../../src/content/reader/ListenButton';
import ListenPlayer from '../../src/content/reader/ListenPlayer';
import PhotoViewer from '../../src/content/reader/PhotoViewer';
import QuoteLinks from '../../src/content/reader/QuoteLinks';
import ShareButton from '../../src/content/reader/ShareButton';
import TextButton from '../../src/content/reader/TextButton';
import { commentIdentity } from '../../src/content/reader/comments';
import { useArticleReader } from '../../src/content/reader/useArticleReader';
import type { Article } from '../../src/content/types';
import { articlePath } from '../../src/content/urls';
import { blogIndex } from './catalog';
import PageStats from './PageStats';

const previews: LinkPreviewSource = {
  collection: 'blog',
  find: (slug) => blogIndex.bySlug.get(slug),
  section: (summary) => {
    const section = blogSections.byId(summary.section);
    return section.english || section.label;
  },
};

export type PostData = Pick<
  Article,
  'slug' | 'title' | 'author' | 'lang' | 'section' | 'locked' | 'share' | 'headings'
>;

/** Interactive reader tools over the post body, shared by static posts and opened locked ones. */
export function ReadingTools({
  post,
  bodyRef,
  portal,
}: {
  post: PostData;
  bodyRef: RefObject<HTMLElement | null>;
  portal?: boolean;
}) {
  const section = blogSections.byId(post.section);
  const eyebrow = `BLOG / ${(section.english || section.label).toUpperCase()}`;
  const page = portal ? bodyRef.current?.closest('.reading-page') : null;
  const actions = page?.querySelector('.reading-header .article-actions') ?? null;
  const footMeta = page?.querySelector('.reading-foot .article-meta') ?? null;
  const comments = page?.querySelector('#comments') ?? null;
  const { term, backlink } = commentIdentity('blog', post.slug);
  // Wait for load so an external giscus iframe never holds up the page's load event on short posts.
  const [loaded, setLoaded] = useState(() => document.readyState === 'complete');

  useArticleReader(bodyRef, post);

  useEffect(() => {
    if (loaded) return;
    const ready = () => setLoaded(true);
    window.addEventListener('load', ready, { once: true });
    return () => window.removeEventListener('load', ready);
  }, [loaded]);

  useLayoutEffect(() => {
    if (!page) return;
    for (const node of page.querySelectorAll('[data-static]')) {
      if (node.closest('#comments') && !loaded) continue;
      node.remove();
    }
  }, [page, loaded]);

  useEffect(() => {
    const svg = page?.querySelector<SVGSVGElement>('.handwritten-signature svg');
    if (svg) return animateSignature(svg);
  }, [page]);

  return (
    <>
      <ArticleToc headings={post.headings} bodyRef={bodyRef} />
      <ContinueReading bodyRef={bodyRef} article={post} />
      <ArticleFigures key={post.slug} bodyRef={bodyRef} />
      <FootnotePreview bodyRef={bodyRef} slug={post.slug} />
      <LinkPreview bodyRef={bodyRef} slug={post.slug} source={previews} />
      <PhotoViewer bodyRef={bodyRef} slug={post.slug} />
      <QuoteLinks bodyRef={bodyRef} article={post} eyebrow={eyebrow} />
      <ListenPlayer bodyRef={bodyRef} article={post} />
      <BackToTop />
      {actions &&
        createPortal(
          <>
            <ListenButton />
            <TextButton />
          </>,
          actions,
        )}
      {footMeta &&
        createPortal(
          <>
            <ShareButton article={post} />
            {features.stats && <PageStats collection="blog" slug={post.slug} />}
          </>,
          footMeta,
        )}
      {comments &&
        loaded &&
        createPortal(
          <Conversation
            what="Comments"
            opening="Loading comments…"
            term={term}
            backlink={backlink}
            thread={term}
            back={`${articlePath('blog', post.slug)}#comments`}
            words={{
              noun: 'comment',
              send: 'Post',
              placeholder: 'Say something about this…',
              empty: 'No comments yet. Yours could be the first.',
            }}
          />,
          comments,
        )}
    </>
  );
}

/** One island for a static blog post: its reader tools, buttons, and comments. */
export default function PostReader({ post }: { post: PostData }) {
  const bodyRef = useRef(document.querySelector<HTMLElement>('.article-body'));
  return <ReadingTools post={post} bodyRef={bodyRef} portal />;
}
