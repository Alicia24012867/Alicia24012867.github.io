/** The sites built from this repository, and where each is published. */
export const published = {
  home: 'https://nymphilia.com/',
  blog: 'https://blog.nymphilia.com/',
  wiki: 'https://wiki.nymphilia.com/',
  docs: 'https://docs.nymphilia.com/',
};

// Each links to the others by their whole addresses. To try all of them on one computer,
// VITE_HOME_URL, VITE_BLOG_URL, VITE_WIKI_URL and VITE_DOCS_URL name the addresses they have there
// (README.md).
export const homeUrl = import.meta.env?.VITE_HOME_URL || published.home;
export const blogUrl = import.meta.env?.VITE_BLOG_URL || published.blog;
export const wikiUrl = import.meta.env?.VITE_WIKI_URL || published.wiki;
export const docsUrl = import.meta.env?.VITE_DOCS_URL || published.docs;

/**
 * Which of them this is; scripts/site.mjs sets it for each site.
 * @type {keyof typeof published}
 */
export const site = import.meta.env?.VITE_SITE || 'home';
