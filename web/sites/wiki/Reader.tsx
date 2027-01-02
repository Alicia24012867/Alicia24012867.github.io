import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { Article } from '../../src/content/types';
import { noteSections } from '../../src/config/sections.mjs';
import ArticleFigures from '../../src/content/reader/ArticleFigures';
import ArticleToc from '../../src/content/reader/ArticleToc';
import FootnotePreview from '../../src/content/reader/FootnotePreview';
import LinkPreview, { type LinkPreviewSource } from '../../src/content/reader/LinkPreview';
import PhotoViewer from '../../src/content/reader/PhotoViewer';
import BackToTop from '../../src/content/reader/BackToTop';
import TextButton from '../../src/content/reader/TextButton';
import { useArticleReader } from '../../src/content/reader/useArticleReader';
import { noteIndex } from '../../src/notes/catalog';

const previews: LinkPreviewSource = {
  collection: 'notes',
  find: (slug) => noteIndex.bySlug.get(slug),
  section: (summary) => noteSections.byId(summary.section).label,
};

type Note = Pick<Article, 'slug' | 'headings' | 'share'>;

/** What helps with reading a note: over the text in the page, or that of an opened one, `body`. */
export default function Reader({
  note,
  body,
}: {
  note: Note;
  body?: RefObject<HTMLElement | null>;
}) {
  const printed = useRef(document.querySelector<HTMLElement>('.article-body'));
  const bodyRef = body ?? printed;
  const [actions, setActions] = useState<Element | null>(null);
  useArticleReader(bodyRef, note);

  useLayoutEffect(() => {
    const page = bodyRef.current?.closest('.reading-page');
    page?.querySelector('[data-static]')?.remove();
    setActions(page?.querySelector('.reading-header .article-actions') ?? null);
  }, [bodyRef, note.slug]);

  return (
    <>
      <ArticleToc headings={note.headings} bodyRef={bodyRef} />
      <ArticleFigures key={note.slug} bodyRef={bodyRef} />
      <FootnotePreview bodyRef={bodyRef} slug={note.slug} />
      <LinkPreview bodyRef={bodyRef} slug={note.slug} source={previews} />
      <PhotoViewer bodyRef={bodyRef} slug={note.slug} />
      <BackToTop />
      {actions && createPortal(<TextButton />, actions)}
    </>
  );
}
