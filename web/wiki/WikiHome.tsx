import { memo, useDeferredValue, useMemo } from 'react';
import Icon from '../src/components/Icon';
import PageHead from '../src/components/layout/PageHead';
import Part from '../src/components/layout/Part';
import ArticleTags from '../src/content/ArticleTags';
import { postDay } from '../src/content/day';
import Entry from '../src/content/Entry';
import { textLanguage } from '../src/content/language.mjs';
import { excerptOf } from '../src/content/search';
import type { ArticleSummary } from '../src/content/types';
import { articleUrl } from '../src/content/urls';
import { useListingQuery } from '../src/hooks/useListingQuery';
import { noteTopics } from '../src/notes/catalog';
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
  const now = new Date();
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
          {note.locked && <span>Locked</span>}
          <span>
            Updated{' '}
            <time dateTime={note.updated || note.date}>
              {postDay(note.updated || note.date, now)}
            </time>
          </span>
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
      <PageHead
        title="Connecting the pieces"
        beside={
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
        }
      >
        Formulas, source code, APIs, and algorithms, kept close at hand.
      </PageHead>
      <div aria-live="polite" aria-busy={pending || query !== deferredQuery}>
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
            <h3>{searching ? 'Nothing here by that name' : 'No notes yet'}</h3>
            <p>{searching ? 'Another word may find it.' : 'Room for the first discovery.'}</p>
            {searching && (
              <button type="button" className="more-link" onClick={() => setQuery('')}>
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
