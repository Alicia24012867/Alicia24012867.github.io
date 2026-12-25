import type { ReactNode } from 'react';
import { noteSections } from '../src/config/sections.mjs';
import { fullDay } from '../src/content/day';
import { textLanguage } from '../src/content/language.mjs';
import MissingDocument from '../src/content/MissingDocument';
import ReadingPage from '../src/content/ReadingPage';
import { tied } from '../src/content/title';
import type { ArticleSummary } from '../src/content/types';
import { listingUrl } from '../src/content/urls';
import { noteIndex, noteTopics } from '../src/notes/catalog';
import { historyOf } from './source';

/** When a note was last looked over, which says more here than when it was begun. */
const Updated = ({ note }: { note: ArticleSummary }) => (
  <span>
    Updated <time dateTime={note.updated || note.date}>{fullDay(note.updated || note.date)}</time>
  </span>
);

/** A note's page: where it belongs, its title and what it is about, over what there is of it. */
export function NotePage({
  note,
  loading,
  children,
}: {
  note: ArticleSummary;
  loading?: boolean;
  children: ReactNode;
}) {
  const topic = noteTopics.find(({ id }) => id === note.section);
  return (
    <ReadingPage
      loading={loading}
      heading={
        <header className="reading-header">
          <nav className="wiki-path" aria-label="Where this note belongs">
            <a href={listingUrl('notes')}>Wiki</a>
            <a href={listingUrl('notes') + (topic?.href ?? '')}>
              {noteSections.byId(note.section).label}
            </a>
          </nav>
          <h1 className="article-title" lang={textLanguage(note.title)}>
            {tied(note.title)}
          </h1>
          <p className="reading-description" lang={textLanguage(note.description)}>
            {note.description}
          </p>
          <div className="article-meta">
            <Updated note={note} />
            <span>{note.readingMinutes} min read</span>
            {!note.locked && (
              <span>
                <a href={historyOf(note)} target="_blank" rel="noopener noreferrer">
                  History
                </a>
              </span>
            )}
          </div>
        </header>
      }
    >
      {children}
    </ReadingPage>
  );
}

/** A note on its way, or one that could not be had. */
export function NoteLoading({ summary, failed }: { summary: ArticleSummary; failed: boolean }) {
  return (
    <NotePage note={summary} loading={!failed}>
      {failed ? (
        <div role="alert">
          <p>This note could not be loaded. Please try again.</p>
          <button className="button button-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      ) : (
        <p className="reading-loading" role="status">
          Loading…
        </p>
      )}
    </NotePage>
  );
}

export const NoteAlone = ({ children }: { children: ReactNode }) => (
  <ReadingPage heading={children} />
);

export const NoteMissing = () => (
  <MissingDocument
    collection="notes"
    bySlug={noteIndex.bySlug}
    title="There is no such note yet."
    all="All notes"
  />
);
