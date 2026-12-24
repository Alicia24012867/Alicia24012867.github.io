import '../src/content/reader/reader.css';
import { useMemo, useRef } from 'react';
import Icon from '../src/components/Icon';
import { noteSections } from '../src/config/sections.mjs';
import ArticleTags from '../src/content/ArticleTags';
import { textLanguage } from '../src/content/language.mjs';
import ArticleFigures from '../src/content/reader/ArticleFigures';
import ArticleToc from '../src/content/reader/ArticleToc';
import FootnotePreview from '../src/content/reader/FootnotePreview';
import LinkPreview, { type LinkPreviewSource } from '../src/content/reader/LinkPreview';
import PhotoViewer from '../src/content/reader/PhotoViewer';
import ReadingProgress from '../src/content/reader/ReadingProgress';
import { useArticleReader } from '../src/content/reader/useArticleReader';
import type { Article, ArticleSummary } from '../src/content/types';
import { articleUrl } from '../src/content/urls';
import { noteIndex } from '../src/notes/catalog';
import { editOf } from './source';
import { NotePage } from './WikiPage';

const previews: LinkPreviewSource = {
  collection: 'notes',
  find: (slug) => noteIndex.bySlug.get(slug),
  section: (summary) => noteSections.byId(summary.section).label,
};

function Others({ title, notes }: { title: string; notes: ArticleSummary[] }) {
  if (!notes.length) return null;
  return (
    <section className="wiki-others">
      <h2>{title}</h2>
      <ul>
        {notes.map((note) => (
          <li key={note.slug}>
            <a href={articleUrl('notes', note.slug)} lang={textLanguage(note.title)}>
              {note.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A note to look things up in: its contents at one side, its text, and the way to others. */
export default function WikiNote({ article: note }: { article: Article }) {
  const bodyRef = useRef<HTMLElement>(null);
  // Keep enhanced DOM nodes intact if the parent renders again.
  const markup = useMemo(() => ({ __html: note.html }), [note.html]);
  useArticleReader(bodyRef, note);

  const linked = note.backlinks.flatMap((slug) => noteIndex.bySlug.get(slug) ?? []);
  const beside = (noteIndex.groups.get(note.section) ?? []).filter(
    ({ slug }) => slug !== note.slug && !note.backlinks.includes(slug),
  );
  return (
    <NotePage note={note}>
      <div className="reading-layout">
        <ArticleToc headings={note.headings} bodyRef={bodyRef} minutes={note.readingMinutes} />
        <div className="reading-content">
          <article
            ref={bodyRef}
            className="article-body"
            lang={note.lang}
            aria-label="Note content"
            dangerouslySetInnerHTML={markup}
          />
          <footer className="wiki-foot">
            <ArticleTags article={note} collection="notes" />
            <Others title="Linked from" notes={linked} />
            <Others title={`More in ${noteSections.byId(note.section).label}`} notes={beside} />
            {!note.locked && (
              <p>
                Something wrong or missing?{' '}
                <a
                  className="more-link"
                  href={editOf(note)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Suggest an edit <Icon name="arrow" />
                </a>
              </p>
            )}
          </footer>
        </div>
        <ArticleFigures key={note.slug} bodyRef={bodyRef} />
        <FootnotePreview bodyRef={bodyRef} slug={note.slug} />
        <LinkPreview bodyRef={bodyRef} slug={note.slug} source={previews} />
        <PhotoViewer bodyRef={bodyRef} slug={note.slug} />
        <ReadingProgress bodyRef={bodyRef} />
      </div>
    </NotePage>
  );
}
