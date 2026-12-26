import notes, { loadSearch } from 'virtual:notes';
import { noteSections } from '../config/sections.mjs';
import { bodyLookup, createContentIndex } from '../content/search';
import type { ArticleSummary } from '../content/types';
import { bodyMatchesQuery, searchPagefindNotes } from './pagefind';

const collator = new Intl.Collator('en');
const sortedNotes = [...notes].sort((a, b) => collator.compare(a.title, b.title));
export const noteTopics = noteSections.collect(notes);
const labels = new Map(noteTopics.map((topic) => [topic.id, topic.label]));
const groupOf = (note: (typeof notes)[number]) => note.section;
export const noteIndex = createContentIndex(sortedNotes, groupOf, labels);

let devBodies: Promise<Record<string, string>> | undefined;

/**
 * Finds full-text body matches for `query`, returning `{ [slug]: body }`. Production builds query
 * the sharded Pagefind index on demand; local dev reads the virtual search module for instant HMR.
 */
export async function searchNoteBodies(query: string): Promise<Record<string, string>> {
  if (!query.trim()) return {};
  if (import.meta.env.DEV) {
    devBodies ??= loadSearch().catch((error) => {
      devBodies = undefined;
      throw error;
    });
    const all = await devBodies;
    const matched: Record<string, string> = {};
    for (const [slug, body] of Object.entries(all)) {
      if (bodyMatchesQuery(body, query)) matched[slug] = body;
    }
    return matched;
  }
  return searchPagefindNotes(query);
}

/** Merges synchronous metadata matches with async full-text body matches in canonical topic order. */
export function mergeNoteGroups(
  metaGroups: ReadonlyMap<string, ArticleSummary[]>,
  bodyMatches: Readonly<Record<string, string>>,
): Map<string, ArticleSummary[]> {
  const merged = new Map<string, ArticleSummary[]>();
  for (const [topic, all] of noteIndex.groups) {
    const meta = new Set(metaGroups.get(topic) ?? []);
    const entries = all.filter((note) => meta.has(note) || Object.hasOwn(bodyMatches, note.slug));
    merged.set(topic, entries);
  }
  return merged;
}

export { bodyLookup };
