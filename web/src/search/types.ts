export type Site = 'blog' | 'wiki' | 'docs' | 'home';

/** A page that the search can find. */
export interface Page {
  /** On its own site, such as `/thoughts_on_ai/`. */
  path: string;
  title: string;
  /** What the lists say under the title. */
  about?: string;
  tags?: string[];
  /** The label of its section, topic or folder. */
  section?: string;
  /** YYYY-MM-DD */
  date?: string;
  text?: string;
  locked?: true;
  /** The text of each PDF page and its first two levels of bookmarks, in order. */
  pdf?: { text: string; headings: [level: number, page: number, title: string][] };
}
export type SearchIndex = Partial<Record<Site, Page[]>>;
