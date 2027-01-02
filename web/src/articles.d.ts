declare module 'virtual:articles' {
  const articles: import('./content/types').ArticleSummary[];
  export function loadArticle(slug: string): Promise<import('./content/types').ArticleBody>;
  export function loadSearch(): Promise<Record<string, string>>;
  export default articles;
}

declare module 'virtual:articles/unlisted' {
  const slugs: string[];
  export default slugs;
}

declare module 'virtual:articles/recent' {
  const recent: import('./content/types').RecentDocument[];
  export default recent;
}

declare module 'virtual:articles/titles' {
  const titles: [slug: string, title: string][];
  export default titles;
}

declare module 'virtual:notes/titles' {
  const titles: [slug: string, title: string][];
  export default titles;
}

declare module 'virtual:notes' {
  const notes: import('./content/types').ArticleSummary[];
  export function loadArticle(slug: string): Promise<import('./content/types').ArticleBody>;
  export function loadSearch(): Promise<Record<string, string>>;
  export default notes;
}

declare module 'virtual:notes/unlisted' {
  const slugs: string[];
  export default slugs;
}

declare module 'virtual:documents' {
  const documents: import('./documents/types').DocumentSummary[];
  export default documents;
}

declare module 'virtual:documents/links' {
  const links: import('./documents/types').DocumentLink[];
  export default links;
}

declare module 'virtual:documents/titles' {
  const titles: [slug: string, title: string][];
  export default titles;
}
