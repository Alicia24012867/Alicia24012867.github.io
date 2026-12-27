import { comments } from '../../src/config/comments';
import { encodeSlug } from '../../src/config/sharing.mjs';
import type { ArticleSummary } from '../../src/content/types';

const repository = `https://github.com/${comments.repo}`;
const fileOf = ({ slug, format }: ArticleSummary) =>
  `content/notes/${encodeSlug(slug)}.${format === 'HTML' ? 'html' : 'md'}`;

/** What became of a note, change by change. */
export const historyOf = (note: ArticleSummary) => `${repository}/commits/main/${fileOf(note)}`;
/** Where a reader can put a note right: GitHub sends the change to Alicia to look at. */
export const editOf = (note: ArticleSummary) => `${repository}/edit/main/${fileOf(note)}`;
