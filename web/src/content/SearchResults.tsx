import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import type { SearchOption } from '../components/layout/SiteSearch';
import { blogSections, noteSections } from '../config/sections.mjs';
import { blogIndex } from '../blog/catalog';
import { loadSearchIndex, noteIndex } from '../notes/catalog';
import { SmallStamp } from '../stamps/Stamp';
import { fullDay } from './day';
import { textLanguage } from './language.mjs';
import Marked from './Marked';
import { byFit, excerptOf, matchesIn, searchTerm } from './search';
import type { ArticleSummary } from './types';
import { articlePath, articleUrl, listingUrl, type Collection } from './urls';

type Index = typeof noteIndex;

/** How many of each kind are shown before a link to all of them. */
const shown = 6;
/** How many of the newest posts and notes are offered before anything is typed. */
const offered = 5;

const kinds = {
  blog: { label: 'Posts', one: 'post', many: 'posts', sections: blogSections },
  notes: { label: 'Wiki', one: 'note', many: 'notes', sections: noteSections },
} as const;
const howMany = (collection: Collection, count: number) =>
  `${count} ${count === 1 ? kinds[collection].one : kinds[collection].many}`;

interface Found {
  collection: Collection;
  entry: ArticleSummary;
  /** Its text, where the search reads it. */
  body: string;
}
interface Group {
  id: string;
  label: string;
  results: Found[];
  /** The place of its first result in the keyboard's order. */
  first: number;
  /** How many there are, and the way to all of them when only some are shown. */
  count?: number;
  all?: { href: string; label: string };
}

const day = ({ entry }: Found) => entry.date.slice(0, 10);
const latest: Found[] = (
  [
    ['blog', blogIndex],
    ['notes', noteIndex],
  ] as const
)
  .flatMap(([collection, index]) =>
    [...index.bySlug.values()].map((entry) => ({ collection, entry, body: '' })),
  )
  .sort((a, b) => day(b).localeCompare(day(a)))
  .slice(0, offered);

/**
 * What the listing would find for the query, best fits first, otherwise in the catalog's order:
 * posts newest first, notes by title. Posts match by title, summary, tags and section, as on
 * the blog; notes also by their text, as on the wiki.
 */
function found(index: Index, query: string) {
  const matching = new Set([...index.filter(query).values()].flat());
  return byFit(
    [...index.bySlug.values()].filter((entry) => matching.has(entry)),
    query,
  );
}

function Result({
  found: { collection, entry, body },
  query,
  id,
  active,
  onPoint,
}: {
  found: Found;
  query: string;
  id: string;
  active: boolean;
  onPoint: () => void;
}) {
  const { sections, one } = kinds[collection];
  const section = sections.byId(entry.section);
  // Notes are in the order of their names, but among the newest of all by their dates.
  const dated = collection === 'blog' || !query;
  // A match in the text alone shows where it is; otherwise the summary says what it is.
  const named = matchesIn(entry.title, query).length || matchesIn(entry.description, query).length;
  const excerpt = named ? undefined : excerptOf(body, query, { before: 16, after: 100 });
  const about = entry.description || (entry.locked ? `Locked ${one}` : '');
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      className="site-search-option"
      onMouseMove={() => !active && onPoint()}
    >
      <a href={articleUrl(collection, entry.slug, query)} tabIndex={-1}>
        {collection === 'blog' ? (
          <SmallStamp path={articlePath(collection, entry.slug)} locked={!!entry.locked} />
        ) : (
          <span className="site-search-note">
            <Icon name="book" />
          </span>
        )}
        <span className="site-search-text">
          <span className="site-search-line">
            <span className="site-search-title" lang={textLanguage(entry.title)}>
              <Marked text={entry.title} query={query} />
            </span>
            <span className="site-search-where">
              {section.label}
              {dated && ` · ${fullDay(entry.date)}`}
            </span>
          </span>
          {excerpt ? (
            <span className="site-search-context" lang={textLanguage(excerpt.text)}>
              {excerpt.before && '…'}
              {excerpt.text.slice(0, excerpt.match[0])}
              <mark className="search-mark">
                {excerpt.text.slice(excerpt.match[0], excerpt.match[1])}
              </mark>
              {excerpt.text.slice(excerpt.match[1])}
              {excerpt.after && '…'}
            </span>
          ) : (
            about && (
              <span className="site-search-context" lang={textLanguage(about)}>
                <Marked text={about} query={query} />
              </span>
            )
          )}
        </span>
        <Icon name="arrow" className="site-search-go" />
      </a>
    </li>
  );
}

/**
 * The results of a site search, grouped into posts and notes, for SiteSearch to choose from.
 * Before anything is typed, the newest of both.
 */
export default function SearchResults({
  query,
  id,
  active,
  onActive,
  onOptions,
}: {
  query: string;
  id: string;
  active: number;
  onActive: (index: number) => void;
  onOptions: (options: SearchOption[]) => void;
}) {
  // Notes are found by their titles at once, and by their text once it arrives.
  const [notes, setNotes] = useState<Index>(noteIndex);
  useEffect(() => {
    let current = true;
    loadSearchIndex()
      .then((index) => current && setNotes(index))
      .catch(() => {
        // Without the text, notes are still found by their titles, summaries and tags.
      });
    return () => {
      current = false;
    };
  }, []);

  const deferred = useDeferredValue(query);
  const term = searchTerm(deferred);
  const typed = term ? deferred : '';
  const groups = useMemo((): Group[] => {
    if (!term)
      return latest.length ? [{ id: 'latest', label: 'Lately', results: latest, first: 0 }] : [];
    const sources = [
      ['blog', blogIndex],
      ['notes', notes],
    ] as const;
    // Each group's results follow the ones before it in the keyboard's order.
    let first = 0;
    return sources.flatMap(([collection, index]) => {
      const entries = found(index, deferred);
      if (!entries.length) return [];
      const group: Group = {
        id: collection,
        label: kinds[collection].label,
        results: entries
          .slice(0, shown)
          .map((entry) => ({ collection, entry, body: index.bodyOf(entry.slug) })),
        first,
        count: entries.length,
        all:
          entries.length > shown
            ? {
                href: listingUrl(collection, deferred.trim()),
                label: `See all ${howMany(collection, entries.length)}`,
              }
            : undefined,
      };
      first += group.results.length + (group.all ? 1 : 0);
      return [group];
    });
  }, [term, deferred, notes]);

  const options = useMemo(() => {
    const list: SearchOption[] = [];
    const add = (href: string) => list.push({ id: `${id}-option-${list.length}`, href });
    for (const { results, all } of groups) {
      for (const { collection, entry } of results) add(articleUrl(collection, entry.slug, typed));
      if (all) add(all.href);
    }
    return list;
  }, [groups, id, typed]);
  useLayoutEffect(() => onOptions(options), [options, onOptions]);

  // The chosen result stays in sight as the keyboard moves through them.
  useEffect(() => {
    document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [id, active, options]);

  const status = !term
    ? ''
    : groups.length
      ? groups.map((group) => howMany(group.id as Collection, group.count ?? 0)).join(' and ')
      : 'No results';

  return (
    <>
      <p className="site-search-status" role="status">
        {status}
      </p>
      {groups.length > 0 && (
        <div
          className={`site-search-results${term ? '' : ' is-latest'}`}
          id={`${id}-list`}
          role="listbox"
          aria-label={term ? 'Results' : 'Newest posts and notes'}
        >
          {groups.map((group) => {
            const last = group.first + group.results.length;
            return (
              <ul key={group.id} role="group" aria-labelledby={`${id}-${group.id}`}>
                <li role="presentation" id={`${id}-${group.id}`} className="site-search-group">
                  {group.label} {group.count && <span>{group.count}</span>}
                </li>
                {group.results.map((result, offset) => (
                  <Result
                    key={result.collection + result.entry.slug}
                    found={result}
                    query={typed}
                    id={`${id}-option-${group.first + offset}`}
                    active={group.first + offset === active}
                    onPoint={() => onActive(group.first + offset)}
                  />
                ))}
                {group.all && (
                  <li
                    id={`${id}-option-${last}`}
                    role="option"
                    aria-selected={last === active}
                    className="site-search-option site-search-all"
                    onMouseMove={() => last !== active && onActive(last)}
                  >
                    <a href={group.all.href} tabIndex={-1}>
                      {group.all.label}
                      <Icon name="arrow" />
                    </a>
                  </li>
                )}
              </ul>
            );
          })}
        </div>
      )}
      {!term ? (
        <p className="site-search-hint">
          Find posts by their title, summary or tags, and notes by any of their words.
        </p>
      ) : (
        !groups.length && (
          <div className="site-search-none">
            <Icon name="cloud" />
            <h2>Only clouds here.</h2>
            <p>
              Nothing found for “{deferred.trim()}”. Try a shorter word, or look through everything.
            </p>
            <div>
              <a className="button button-ghost" href={listingUrl('blog')}>
                <Icon name="pen" />
                All posts
              </a>
              <a className="button button-ghost" href={listingUrl('notes')}>
                <Icon name="book" />
                All notes
              </a>
            </div>
          </div>
        )
      )}
    </>
  );
}
