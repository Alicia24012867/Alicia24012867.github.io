import { useEffect, useMemo, useState } from 'react';
import { sharePath } from '../../src/config/sharing.mjs';
import { bodyLookup, createContentFilter } from '../../src/content/search';
import { labels, noteIndex } from '../../src/notes/catalog';
import { loadIndex } from '../../src/search/load';

export function useNoteSearch(query: string) {
  const term = query.trim();
  const [bodies, setBodies] = useState<Record<string, string>>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!term || bodies) return;
    let current = true;
    setFailed(false);
    loadIndex()
      .then(({ wiki }) => {
        if (!current) return;
        const texts = new Map(wiki?.map((page) => [page.path, page.text]));
        setBodies(
          Object.fromEntries(
            [...noteIndex.bySlug.keys()].map((slug) => [
              slug,
              texts.get(sharePath('/', slug)) ?? '',
            ]),
          ),
        );
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [term, bodies, attempt]);

  const filter = useMemo(
    () => (bodies ? createContentFilter(noteIndex.groups, labels, bodies) : noteIndex.filter),
    [bodies],
  );
  const groups = filter(term);
  const waiting = !!term && !bodies && ![...groups.values()].some((entries) => entries.length);
  return {
    groups,
    bodyOf: bodyLookup(bodies ?? {}),
    pending: waiting && !failed,
    failed: waiting && failed,
    retry: () => retry(attempt + 1),
  };
}
