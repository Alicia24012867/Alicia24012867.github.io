import type { DocumentSummary } from './types';

/** Authors and venue joined for a paper's secondary line, or empty when neither is given. */
export function byline(document: Pick<DocumentSummary, 'authors' | 'venue'>) {
  return [document.authors.join(', '), document.venue].filter(Boolean).join(' · ');
}

/** The line under a document's title in the list: authors and venue for papers, otherwise the summary. */
export function entryAbout(
  document: Pick<DocumentSummary, 'section' | 'authors' | 'venue' | 'description'>,
) {
  if (document.section === 'papers' && document.authors.length) return byline(document);
  return document.description || (document.section === 'papers' ? document.venue : '');
}
