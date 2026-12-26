import { site, wikiUrl } from '../config/sites.mjs';
import { caseless, searchTerm } from '../content/search.ts';

interface PagefindResultData {
  meta?: { slug?: string };
  content?: string;
}

interface PagefindModule {
  options(opts: { basePath?: string; noWorker?: boolean }): Promise<void>;
  init(): Promise<void>;
  search(
    query: string,
  ): Promise<{ results: Array<{ id: string; data(): Promise<PagefindResultData> }> }>;
}

const bundleBase = () => (site === 'wiki' ? '/pagefind/' : new URL('pagefind/', wikiUrl).href);

let loader: Promise<PagefindModule> | undefined;
const bodyCache = new Map<string, string>();

/** Loads the sharded Pagefind runtime once; retries cleanly after a transient offline failure. */
function loadPagefind(): Promise<PagefindModule> {
  if (!loader) {
    const base = bundleBase();
    loader = import(/* @vite-ignore */ `${base}pagefind.js`)
      .then(async (pf: PagefindModule) => {
        // Cross-origin Workers (blog -> wiki) are blocked by browsers; skip the failed attempt.
        await pf.options({ basePath: base, ...(site !== 'wiki' ? { noWorker: true } : {}) });
        await pf.init();
        return pf;
      })
      .catch((error) => {
        loader = undefined;
        throw error;
      });
  }
  return loader;
}

/**
 * Verifies a candidate body actually matches the query so Pagefind's single-letter compound
 * fallback (e.g. matching math variables `$n$`, `$x$` on unknown words) never yields false hits.
 */
export function bodyMatchesQuery(body: string, query: string): boolean {
  const needle = searchTerm(query);
  if (!needle) return false;
  if (caseless(needle).find(body)) return true;
  const parts = needle.split(/\s+/).filter(Boolean);
  return parts.length > 1 && parts.every((part) => !!caseless(part).find(body));
}

/**
 * Queries the sharded Pagefind index for full-text note matches and returns `{ [slug]: body }`
 * for matching notes (verified against `bodyMatchesQuery` and cached per slug in memory).
 */
export async function searchPagefindNotes(
  query: string,
  limit = 24,
): Promise<Record<string, string>> {
  const needle = searchTerm(query);
  if (!needle) return {};
  const pf = await loadPagefind();
  const { results } = await pf.search(needle);
  const candidates = results.slice(0, limit);
  const entries = await Promise.all(
    candidates.map(async (result) => {
      const cached = bodyCache.get(result.id);
      if (cached !== undefined) {
        const [slug, body] = cached.split('\0');
        return { slug, body };
      }
      const data = await result.data();
      const slug = data.meta?.slug ?? '';
      const body = data.content ?? '';
      if (slug) bodyCache.set(result.id, `${slug}\0${body}`);
      return { slug, body };
    }),
  );
  const matched: Record<string, string> = {};
  for (const { slug, body } of entries) {
    if (slug && bodyMatchesQuery(body, needle)) matched[slug] = body;
  }
  return matched;
}
