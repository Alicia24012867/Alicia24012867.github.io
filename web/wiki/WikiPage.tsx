import { Fragment, type ReactNode } from 'react';
import Icon from '../src/components/Icon';
import { noteSections } from '../src/config/sections.mjs';
import { fullDay } from '../src/content/day';
import { textLanguage } from '../src/content/language.mjs';
import { suggestionsFor } from '../src/content/suggest';
import { tied } from '../src/content/title';
import type { ArticleSummary } from '../src/content/types';
import { listingUrl } from '../src/content/urls';
import { noteIndex, noteTopics } from '../src/notes/catalog';
import { historyOf } from './source';
import '../src/sky/sky.css';

/** The homepage's painted sky, but without its hours and its weather: here it stands still. */
export function WikiSky({ className, children }: { className: string; children: ReactNode }) {
  return (
    <section className={`page-sky over-clouds ${className}`}>
      <span className="sky-light" aria-hidden="true" />
      <div className="journal-width">{children}</div>
    </section>
  );
}

/** When a note was last looked over, which says more here than when it was begun. */
export const Updated = ({ note }: { note: ArticleSummary }) => (
  <span className="article-date">
    Updated <time dateTime={note.updated || note.date}>{fullDay(note.updated || note.date)}</time>
  </span>
);

/** A note's page: where it belongs, its title and what it is about, over what there is of it. */
export function NotePage({ note, children }: { note: ArticleSummary; children: ReactNode }) {
  const topic = noteTopics.find(({ id }) => id === note.section);
  return (
    <div className="reading-page">
      <WikiSky className="reading-sky">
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
            <span className="reading-time">{note.readingMinutes} min read</span>
            {!note.locked && (
              <span>
                <a href={historyOf(note)} target="_blank" rel="noopener noreferrer">
                  History
                </a>
              </span>
            )}
          </div>
        </header>
      </WikiSky>
      <div className="journal-width">{children}</div>
    </div>
  );
}

/** A note on its way, or one that could not be had. */
export function NoteLoading({ summary, failed }: { summary: ArticleSummary; failed: boolean }) {
  return (
    <NotePage note={summary}>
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
  <WikiSky className="reading-sky is-alone">{children}</WikiSky>
);

/** At an address that no note has: what it may have meant, and the way to them all. */
export function NoteMissing() {
  const titles = [...noteIndex.bySlug.values()].map(({ slug, title }) => [slug, title] as const);
  const meant = suggestionsFor(window.location.pathname, { notes: titles });
  return (
    <NoteAlone>
      <div className="journal-empty missing-article">
        <Icon name="cloud" />
        <h1>There is no such note yet.</h1>
        <p>
          {meant.length ? 'Perhaps you meant ' : 'It may have moved, or may still be a draft.'}
          {meant.map(({ path, title }, index) => (
            <Fragment key={path}>
              {index > 0 && ' or '}
              <a href={path} lang={textLanguage(title)}>
                {title}
              </a>
              {index === meant.length - 1 && '?'}
            </Fragment>
          ))}
        </p>
        <a className="button button-primary" href={listingUrl('notes')}>
          All notes
          <Icon name="arrow" />
        </a>
      </div>
    </NoteAlone>
  );
}
