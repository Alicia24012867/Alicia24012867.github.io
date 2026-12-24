// The two sites built from this repository: Alicia's homepage, and the wiki with the notes.
// Each links to the other by its whole address. To try both on one computer, VITE_HOME_URL and
// VITE_WIKI_URL name the addresses they have there (docs/notes.md).
export const homeUrl = import.meta.env?.VITE_HOME_URL || 'https://nymphilia.com/';
export const wikiUrl = import.meta.env?.VITE_WIKI_URL || 'https://wiki.nymphilia.com/';

/** Whether this is the wiki; vite.wiki.config.ts says so. */
export const inWiki = import.meta.env?.VITE_SITE === 'wiki';
