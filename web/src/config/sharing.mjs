import { blogUrl, docsUrl, homeUrl, site, wikiUrl } from './sites.mjs';

// Static share addresses stay identical in the sites, the builds and the content pipeline.
// Every published document lives at <base><slug>/ instead of a query parameter.

/**
 * Where the posts, the notes and the documents are, seen from one of the sites: at the root of
 * their own, and at a whole address from any other.
 * @param {typeof site} from
 */
const basesFrom = (from) => ({
  blog: from === 'blog' ? '/' : blogUrl,
  notes: from === 'wiki' ? '/' : wikiUrl,
  docs: from === 'docs' ? '/' : docsUrl,
});
export const shareBases = basesFrom(site);

/** @param {string} slug */
export const encodeSlug = (slug) =>
  String(slug)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

/**
 * Inverse of encodeSlug; undefined when a segment is not valid percent-encoding.
 * @param {string} path
 */
export function decodeSlug(path) {
  try {
    return path
      .split('/')
      .map((segment) => decodeURIComponent(segment))
      .join('/');
  } catch {
    return undefined;
  }
}

/** @param {string} basePath @param {string} slug */
export const sharePath = (basePath, slug) => basePath + encodeSlug(slug) + '/';

/**
 * A document's name, for example /blog/moments/, as if the sites were one. Its comments and the
 * blog API know it by this name, whatever address its page has.
 * @param {keyof typeof shareBases} collection
 * @param {string} slug
 */
export const pageName = (collection, slug) => sharePath(`/${collection}/`, slug);

/**
 * Where the page of a name is, seen from one of the sites: /blog/moments/ on the blog, /notes/… on
 * the wiki, /docs/… on the site of the documents, and any other, such as /about/, on the homepage's.
 * @param {string} name
 */
export function addressOf(name, from = site) {
  const [, collection, rest] = /^\/(blog|notes|docs)\/(.*)$/s.exec(name) ?? [];
  if (collection)
    return basesFrom(from)[/** @type {'blog' | 'notes' | 'docs'} */ (collection)] + rest;
  return from === 'home' ? name : homeUrl + name.slice(1);
}
