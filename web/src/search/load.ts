import type { SearchIndex } from './types';

let index: Promise<SearchIndex> | undefined;

export async function readJson<T>(url: string | URL): Promise<T> {
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) throw new Error('Search unavailable');
  return response.json();
}

export function loadIndex() {
  return (index ??= readJson<SearchIndex>('/search.json').catch((error) => {
    index = undefined;
    throw error;
  }));
}
