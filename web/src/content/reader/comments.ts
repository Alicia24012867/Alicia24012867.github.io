import { pageName } from '../../config/sharing.mjs';
import { absoluteUrl, articlePath, type Collection } from '../urls.ts';

/** One discussion for each document, under its name: whatever address its page has, or had. */
export function commentIdentity(collection: Collection, slug: string) {
  return {
    term: pageName(collection, slug),
    backlink: absoluteUrl(articlePath(collection, slug)) + '#comments',
  };
}

export const commentTheme = (theme: string | undefined) =>
  absoluteUrl('/giscus/' + (theme === 'night' ? 'night' : 'day') + '.css');
