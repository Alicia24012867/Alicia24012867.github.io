import { useEffect, useMemo, useState } from 'react';
import { bodyLookup, mergeNoteGroups, noteIndex, searchNoteBodies } from '../../src/notes/catalog';

interface BodySearchState {
  query: string;
  bodies: Record<string, string>;
  failed: boolean;
}

export function useNoteSearch(query: string) {
  const trimmed = query.trim();
  const [state, setState] = useState<BodySearchState>({ query: '', bodies: {}, failed: false });

  useEffect(() => {
    if (!trimmed) return;
    let cancelled = false;
    searchNoteBodies(trimmed)
      .then((bodies) => {
        if (!cancelled) setState({ query: trimmed, bodies, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ query: trimmed, bodies: {}, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [trimmed]);

  const settled = !trimmed || state.query === trimmed;
  const bodies = settled && !state.failed ? state.bodies : {};
  const metaGroups = useMemo(
    () => (trimmed ? noteIndex.filter(trimmed) : noteIndex.groups),
    [trimmed],
  );
  const groups = useMemo(
    () => (trimmed ? mergeNoteGroups(metaGroups, bodies) : noteIndex.groups),
    [trimmed, metaGroups, bodies],
  );
  const bodyOf = useMemo(() => bodyLookup(bodies), [bodies]);
  const hasMetaHits = useMemo(
    () => [...metaGroups.values()].some((entries) => entries.length > 0),
    [metaGroups],
  );

  return {
    groups,
    bodyOf,
    // Keep instant metadata results visible while sharded full-text lookup finishes.
    pending: !!trimmed && !settled && !hasMetaHits,
    failed: !!trimmed && settled && state.failed && !hasMetaHits,
    retry: () => window.location.reload(),
  };
}
