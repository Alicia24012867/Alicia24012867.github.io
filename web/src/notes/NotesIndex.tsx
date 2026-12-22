import { memo, useDeferredValue, useMemo } from 'react';
import type { ArticleSummary } from '../content/types';
import { useNoteSearch } from './useNoteSearch';
import Icon from '../components/Icon';
import PetalSky from '../components/petals/PetalSky';
import { petals } from '../config/petals';
import Sky from '../sky/Sky';
import DrawnLine from '../lines/DrawnLine';
import ArticleTags from '../content/ArticleTags';
import ArticleMeta from '../content/ArticleMeta';
import Marked from '../content/Marked';
import { excerptOf } from '../content/search';
import { articleUrl } from '../content/urls';
import { textLanguage } from '../content/language.mjs';
import { useListingQuery } from '../hooks/useListingQuery';
import { noteIndex, noteTopics } from './catalog';
import Constellation from './Constellation';

const noteCount = (count: number) => `${count} ${count === 1 ? 'note' : 'notes'}`;

/** Where the note's text matches the search, around the first match. */
function NoteExcerpt({ body, query }: { body: string; query: string }) {
  const excerpt = excerptOf(body, query);
  if (!excerpt) return null;
  const { text, match } = excerpt;
  return (
    <p className="search-excerpt" lang={textLanguage(text)}>
      {excerpt.before && '…'}
      {text.slice(0, match[0])}
      <mark className="search-mark">{text.slice(match[0], match[1])}</mark>
      {text.slice(match[1])}
      {excerpt.after && '…'}
    </p>
  );
}

function NoteEntry({
  note,
  onTag,
  query,
  body,
}: {
  note: ArticleSummary;
  onTag: (tag: string) => void;
  query: string;
  body: string;
}) {
  return (
    <article className="note-entry" data-arrive="">
      <div>
        {note.locked && (
          <span className="article-lock">
            <Icon name="lock" />
            Locked
          </span>
        )}
        <h3 className="article-title">
          <a href={articleUrl('notes', note.slug, query)} lang={textLanguage(note.title)}>
            <Marked text={note.title} query={query} />
          </a>
        </h3>
        {note.description && (
          <p lang={textLanguage(note.description)}>
            <Marked text={note.description} query={query} />
          </p>
        )}
        <NoteExcerpt body={body} query={query} />
        <ArticleMeta article={note} compact />
        <ArticleTags article={note} onTag={onTag} />
      </div>
      <a
        className="journal-read"
        href={articleUrl('notes', note.slug, query)}
        aria-label={`Read: ${note.title}`}
      >
        <Icon name="arrow" />
      </a>
    </article>
  );
}

const NoteEntries = memo(function NoteEntries({
  entries,
  onTag,
  query,
  bodyOf,
}: {
  entries: ArticleSummary[];
  onTag: (tag: string) => void;
  query: string;
  bodyOf: (slug: string) => string;
}) {
  return entries.map((note) => (
    <NoteEntry note={note} onTag={onTag} query={query} body={bodyOf(note.slug)} key={note.slug} />
  ));
});

export default function NotesIndex() {
  const { query, setQuery } = useListingQuery();
  const deferredQuery = useDeferredValue(query);
  const { index, pending, failed, retry } = useNoteSearch(deferredQuery);
  const shelves = useMemo(() => {
    const groups = pending || failed ? index.groups : index.filter(deferredQuery);
    return noteTopics.flatMap((topic) => {
      const entries = groups.get(topic.id);
      return entries?.length ? [{ topic, entries }] : [];
    });
  }, [index, deferredQuery, pending, failed]);
  const count = shelves.reduce((total, { entries }) => total + entries.length, 0);
  const searching = !!deferredQuery.trim();

  return (
    <>
      <Sky className="page-sky over-clouds journal-hero">
        <PetalSky count={petals.inPageSky} />
        <div className="journal-width">
          <p className="eyebrow">
            <span /> NOTES / KNOWLEDGE BASE
          </p>
          <h1>
            Connecting the pieces<span>.</span>
          </h1>
          <p className="journal-description">
            <span>Formulas, source code, APIs, and algorithms. Learn, record, revisit.</span>{' '}
            <span>The blog holds complete stories. These notes keep knowledge close at hand.</span>
          </p>
          <DrawnLine place="whisper" />
          <div className="journal-doodle is-beside-notes" aria-hidden="true">
            <Constellation />
            <i>pieces, connected</i>
          </div>
        </div>
      </Sky>
      <div className="journal-width journal-list-section">
        <div className="journal-list-heading">
          <div>
            <p className="eyebrow">BROWSE THE WIKI</p>
            <h2>
              <span>
                Knowledge <span className="brushed">index</span>
              </span>
              <span className="article-count">{noteIndex.bySlug.size}</span>
            </h2>
          </div>
          <label className="article-search">
            <span className="visually-hidden">Search note titles, content, or tags</span>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search formulas, APIs, keywords…"
              value={query}
              lang={textLanguage(query)}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        {/* A single topic is the page itself. */}
        {shelves.length > 1 && (
          <nav className="note-topics" aria-label="Knowledge topics">
            {shelves.map(({ topic, entries }) => (
              <a key={topic.id} href={topic.href}>
                <strong>{topic.label}</strong>
                {topic.description && <span>{topic.description}</span>}
                <small>
                  {noteCount(entries.length)} <Icon name="down" />
                </small>
              </a>
            ))}
          </nav>
        )}
        <div aria-live="polite" aria-busy={pending || query !== deferredQuery}>
          <p className="note-results">
            {pending
              ? 'Searching…'
              : failed
                ? 'Search could not be loaded.'
                : searching
                  ? `${noteCount(count)} found`
                  : 'Organized by topic · Always evolving'}
          </p>
          {failed && (
            <button className="button button-primary" onClick={retry}>
              Reload search
            </button>
          )}
          {!pending && !failed && count === 0 && (
            <div className="journal-empty">
              <Icon name="cloud" />
              <h3>{searching ? 'No matching notes' : 'No notes yet'}</h3>
              <p>
                {searching
                  ? 'Try another keyword or clear your search.'
                  : 'Room for the next discovery.'}
              </p>
              {searching && (
                <button className="button button-primary" onClick={() => setQuery('')}>
                  View all notes
                </button>
              )}
            </div>
          )}
          {!pending &&
            !failed &&
            shelves.map(({ topic, entries }) => (
              <section
                className="journal-shelf"
                id={topic.anchorId}
                key={topic.id}
                aria-labelledby={`title-${topic.anchorId}`}
              >
                <div className="journal-shelf-heading">
                  <h3 id={`title-${topic.anchorId}`}>
                    {topic.label}
                    <span className="article-count">{entries.length}</span>
                  </h3>
                  {topic.description && <p>{topic.description}</p>}
                </div>
                <NoteEntries
                  entries={entries}
                  onTag={setQuery}
                  query={deferredQuery}
                  bodyOf={index.bodyOf}
                />
              </section>
            ))}
        </div>
      </div>
    </>
  );
}
