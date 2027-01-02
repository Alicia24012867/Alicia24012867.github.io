import { docsUrl } from '../config/sites.mjs';
import { readJson } from './load.ts';
import { readWords, type PageWords } from './words.ts';

// Each path includes a hash of the text. The finder and dialog can keep sharing it after a swap.
export const texts = new Map<string, PageWords[]>();
const loading = new Map<string, Promise<PageWords[]>>();

export function loadText(path: string, base = docsUrl): Promise<PageWords[]> {
  const saved = texts.get(path);
  if (saved) return Promise.resolve(saved);
  let request = loading.get(path);
  if (!request) {
    request = readJson<string[]>(new URL(path, base))
      .then((pages) => {
        const words = pages.map(readWords);
        texts.set(path, words);
        return words;
      })
      .finally(() => loading.delete(path));
    loading.set(path, request);
  }
  return request;
}
