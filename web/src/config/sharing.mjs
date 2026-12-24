import { homeUrl, inWiki, wikiUrl } from './sites.mjs';

// Static share addresses stay identical in the site, the build and the content pipeline.
// Every published document lives at <base><slug>/ instead of a query parameter: a post on the
// homepage's site, a note on the wiki. To the other of the two, its base is a whole address.
export const shareBases = inWiki
  ? { blog: `${homeUrl}blog/`, notes: '/' }
  : { blog: '/blog/', notes: wikiUrl };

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
