import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import Icon from '../../src/components/Icon';
import type { SearchOption } from './SiteSearch';
import { blogSections, noteSections } from '../../src/config/sections.mjs';
import { blogIndex } from './catalog';
import { bodyLookup, mergeNoteGroups, noteIndex, searchNoteBodies } from '../../src/notes/catalog';
import { fullDay } from '../../src/content/day';
import { textLanguage } from '../../src/content/language.mjs';
import Marked from '../../src/content/Marked';
import { byFit, excerptOf, matchesIn, searchTerm } from '../../src/content/search';
import type { ArticleSummary } from '../../src/content/types';
import { articleUrl, listingUrl, type Collection } from '../../src/content/urls';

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
function foundFromGroups(
  bySlug: ReadonlyMap<string, ArticleSummary>,
  groups: ReadonlyMap<string, ArticleSummary[]>,
  query: string,
) {
  const matching = new Set([...groups.values()].flat());
  return byFit(
    [...bySlug.values()].filter((entry) => matching.has(entry)),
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
  // Before anything is typed, a name and a day are enough.
  const about = query && (entry.description || (entry.locked ? `Locked ${one}` : ''));
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      className="site-search-option"
      onMouseMove={() => !active && onPoint()}
    >
      <a href={articleUrl(collection, entry.slug, query)} tabIndex={-1}>
        <span className="site-search-line">
          <span className="site-search-title" lang={textLanguage(entry.title)}>
            <Marked text={entry.title} query={query} />
          </span>
          <span className="site-search-where">
            {[query && section.label, dated && fullDay(entry.date)].filter(Boolean).join(' · ')}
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
  const deferred = useDeferredValue(query);
  const term = searchTerm(deferred);
  const typed = term ? deferred : '';
  // Notes match by title/tags at once, and by full text via sharded Pagefind as results arrive.
  const [noteBodies, setNoteBodies] = useState<{ term: string; bodies: Record<string, string> }>({
    term: '',
    bodies: {},
  });
  useEffect(() => {
    if (!term) return;
    let current = true;
    searchNoteBodies(deferred)
      .then((bodies) => current && setNoteBodies({ term, bodies }))
      .catch(() => {
        // Without the sharded index, notes are still found by their titles, summaries and tags.
      });
    return () => {
      current = false;
    };
  }, [term, deferred]);

  const groups = useMemo((): Group[] => {
    if (!term)
      return latest.length ? [{ id: 'latest', label: 'Lately', results: latest, first: 0 }] : [];
    const bodies = noteBodies.term === term ? noteBodies.bodies : {};
    const noteBodyOf = bodyLookup(bodies);
    const sources: Array<
      readonly [
        Collection,
        ReadonlyMap<string, ArticleSummary>,
        ReadonlyMap<string, ArticleSummary[]>,
        (slug: string) => string,
      ]
    > = [
      ['blog', blogIndex.bySlug, blogIndex.filter(deferred), blogIndex.bodyOf],
      ['notes', noteIndex.bySlug, mergeNoteGroups(noteIndex.filter(deferred), bodies), noteBodyOf],
    ];
    // Each group's results follow the ones before it in the keyboard's order.
    let first = 0;
    return sources.flatMap(([collection, bySlug, filtered, bodyOf]) => {
      const entries = foundFromGroups(bySlug, filtered, deferred);
      if (!entries.length) return [];
      const group: Group = {
        id: collection,
        label: kinds[collection].label,
        results: entries
          .slice(0, shown)
          .map((entry) => ({ collection, entry, body: bodyOf(entry.slug) })),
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
  }, [term, deferred, noteBodies]);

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
          className="site-search-results"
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
      {term && !groups.length && (
        <p className="site-search-none">
          Nothing found for “{deferred.trim()}”. Try a shorter word, or look through{' '}
          <a href={listingUrl('blog')}>all posts</a> or <a href={listingUrl('notes')}>all notes</a>.
        </p>
      )}
    </>
  );
}
