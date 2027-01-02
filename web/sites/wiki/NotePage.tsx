import type { ReactNode } from 'react';
import { noteSections } from '../../src/config/sections.mjs';
import { fullDay } from '../../src/content/day';
import { textLanguage } from '../../src/content/language.mjs';
import ArticleTags from '../../src/content/ArticleTags';
import ReadingPage from '../../src/content/ReadingPage';
import { tied } from '../../src/content/title';
import type { ArticleSummary } from '../../src/content/types';
import { articleUrl, listingUrl } from '../../src/content/urls';
import { noteIndex, noteTopics } from '../../src/notes/catalog';
import { editOf, historyOf } from './source';

/** When a note was last looked over, which says more here than when it was begun. */
const Updated = ({ note }: { note: ArticleSummary }) => (
  <span>
    <span className="updated-word">Updated </span>
    <time dateTime={note.updated || note.date}>{fullDay(note.updated || note.date)}</time>
  </span>
);

/** A note's page: its title, what it is about and where it belongs, over what there is of it. */
export function NotePage({ note, children }: { note: ArticleSummary; children: ReactNode }) {
  const topic = noteTopics.find(({ id }) => id === note.section);
  return (
    <ReadingPage
      heading={
        <header className="reading-header has-facts">
          <h1 className="article-title" lang={textLanguage(note.title)}>
            {tied(note.title)}
          </h1>
          <p className="reading-description" lang={textLanguage(note.description)}>
            {note.description}
          </p>
          <div className="article-meta">
            <span>
              <a href={listingUrl('notes') + (topic?.href ?? '')}>
                {noteSections.byId(note.section).label}
              </a>
            </span>
            <Updated note={note} />
            <span>{note.readingMinutes} min read</span>
            {!note.locked && (
              <span>
                <a href={historyOf(note)} target="_blank" rel="noopener noreferrer">
                  History
                </a>
              </span>
            )}
            <div className="article-actions">
              {/* Keeps the place of the button that the reader brings (Reader.tsx). */}
              {!note.locked && (
                <span className="article-text" data-static="">
                  <button
                    type="button"
                    aria-label="Text settings"
                    aria-haspopup="dialog"
                    aria-expanded={false}
                  >
                    Text
                  </button>
                </span>
              )}
            </div>
          </div>
        </header>
      }
    >
      {children}
    </ReadingPage>
  );
}

function Others({ title, notes }: { title: string; notes: ArticleSummary[] }) {
  if (!notes.length) return null;
  return (
    <section className="wiki-others has-name">
      <h2 className="part-name">{title}</h2>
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

export function NoteFooter({ note, backlinks }: { note: ArticleSummary; backlinks: string[] }) {
  const linked = backlinks.flatMap((slug) => noteIndex.bySlug.get(slug) ?? []);
  const beside = (noteIndex.groups.get(note.section) ?? []).filter(
    ({ slug }) => slug !== note.slug && !backlinks.includes(slug),
  );
  return (
    <footer className="wiki-foot">
      <ArticleTags article={note} collection="notes" />
      <Others title="Linked from" notes={linked} />
      <Others title={`More in ${noteSections.byId(note.section).label}`} notes={beside} />
      {!note.locked && (
        <p>
          Something wrong or missing?{' '}
          <a href={editOf(note)} target="_blank" rel="noopener noreferrer">
            Suggest an edit
          </a>
        </p>
      )}
    </footer>
  );
}
