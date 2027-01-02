import type { SearchIndex } from './types';

let index: Promise<SearchIndex> | undefined;

/** Asked for in the page's own way: without credentials, browsers open a connection of its own for
 * it, which from far away takes longer than the file. */
export async function readJson<T>(url: string | URL): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Search unavailable');
  return response.json();
}

export function loadIndex() {
  return (index ??= readJson<SearchIndex>('/search.json').catch((error) => {
    index = undefined;
    throw error;
  }));
}
