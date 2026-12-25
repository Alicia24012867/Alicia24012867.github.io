import { lockedTitle } from '../../config/locked.mjs';
import { articlePath, type Collection } from '../urls';
import type { ArticleSummary } from '../types';

/**
 * An unlisted locked document is in no listing: only its own page says that there is one, and
 * everything else about it, its title too, comes once it opens.
 */
export function unlistedSummary(collection: Collection, slug: string): ArticleSummary | undefined {
  if (!document.querySelector('meta[name="locked-article"]')) return undefined;
  const image = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
  return {
    slug,
    title: lockedTitle(collection),
    date: '',
    updated: '',
    pin: false,
    description: '',
    tags: [],
    section: '',
    format: 'Markdown',
    lang: '',
    readingMinutes: 0,
    wordCount: 0,
    hasMath: false,
    share: { path: articlePath(collection, slug), image: image ?? '' },
    locked: true,
  };
}
