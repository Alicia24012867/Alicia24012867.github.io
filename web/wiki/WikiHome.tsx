import { memo, useDeferredValue, useMemo } from 'react';
import Icon from '../src/components/Icon';
import '../src/components/layout/page-head.css';
import Part from '../src/components/layout/Part';
import ArticleTags from '../src/content/ArticleTags';
import Entry from '../src/content/Entry';
import { textLanguage } from '../src/content/language.mjs';
import { excerptOf } from '../src/content/search';
import type { ArticleSummary } from '../src/content/types';
import { articleUrl } from '../src/content/urls';
import { useListingQuery } from '../src/hooks/useListingQuery';
import { noteTopics } from '../src/notes/catalog';
import Constellation from './Constellation';
import { Updated, WikiSky } from './WikiPage';
import { useNoteSearch } from './useNoteSearch';

/** Where the note's text matches the search, around the first match. */
function Excerpt({ body, query }: { body: string; query: string }) {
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

const Notes = memo(function Notes({
  notes,
  query,
  bodyOf,
  onTag,
}: {
  notes: ArticleSummary[];
  query: string;
  bodyOf: (slug: string) => string;
  onTag: (tag: string) => void;
}) {
  return (
    <ul className="entries">
      {notes.map((note) => (
        <Entry
          key={note.slug}
          href={articleUrl('notes', note.slug, query)}
          title={note.title}
          about={note.description}
          query={query}
          more={
            query && (
              <>
                <Excerpt body={bodyOf(note.slug)} query={query} />
                <ArticleTags article={note} onTag={onTag} />
              </>
            )
          }
        >
          <Updated note={note} />
          {note.locked ? <span>Locked</span> : <span>{note.readingMinutes} min read</span>}
        </Entry>
      ))}
    </ul>
  );
});

/** The wiki's first page: what it is, a search through all of it, and its contents by topic. */
export default function WikiHome() {
  const { query, setQuery } = useListingQuery();
  const deferredQuery = useDeferredValue(query);
  const { index, pending, failed, retry } = useNoteSearch(deferredQuery);
  const topics = useMemo(() => {
    const groups = pending || failed ? index.groups : index.filter(deferredQuery);
    return noteTopics.flatMap((topic) => {
      const notes = groups.get(topic.id);
      return notes?.length ? [{ topic, notes }] : [];
    });
  }, [index, deferredQuery, pending, failed]);
  const count = topics.reduce((total, { notes }) => total + notes.length, 0);
  const searching = !!deferredQuery.trim();

  return (
    <>
      <WikiSky className="page-head">
        <div>
          <h1>
            Connecting the pieces<span>.</span>
          </h1>
          <p className="page-head-words">
            Formulas, source code, APIs, and algorithms, kept close at hand.
          </p>
          <label className="article-search">
            <span className="visually-hidden">Search titles, text, and tags</span>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search the wiki"
              value={query}
              lang={textLanguage(query)}
              onChange={(event) => setQuery(event.target.value)}
            />
            <kbd aria-hidden="true">/</kbd>
          </label>
        </div>
        <div className="page-drawing">
          <Constellation />
        </div>
      </WikiSky>
      <div
        className="wiki-contents"
        aria-live="polite"
        aria-busy={pending || query !== deferredQuery}
      >
        {searching && (
          <p className="wiki-found page-width">
            {pending
              ? 'Searching…'
              : failed
                ? 'The search could not be loaded.'
                : `${count} ${count === 1 ? 'note' : 'notes'} found`}
          </p>
        )}
        {failed && (
          <button className="button button-primary" onClick={retry}>
            Try again
          </button>
        )}
        {!pending && !failed && !count && (
          <div className="journal-empty">
            <Icon name="cloud" />
            <h3>{searching ? 'Nothing here by that name' : 'No notes yet'}</h3>
            <p>{searching ? 'Another word may find it.' : 'Room for the first discovery.'}</p>
            {searching && (
              <button className="button button-primary" onClick={() => setQuery('')}>
                All notes
              </button>
            )}
          </div>
        )}
        {!pending &&
          !failed &&
          topics.map(({ topic, notes }) => (
            <Part
              key={topic.id}
              id={topic.anchorId}
              title={topic.label}
              about={topic.description && <p>{topic.description}</p>}
            >
              <Notes notes={notes} query={deferredQuery} bodyOf={index.bodyOf} onTag={setQuery} />
            </Part>
          ))}
      </div>
    </>
  );
}
