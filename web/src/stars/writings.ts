import articles from 'virtual:articles';
import notes from 'virtual:notes';
import { articlePath, type Collection } from '../content/urls';

/** Everything written here, the oldest first: the order in which the petals came out. */
export const writings = [
  ...articles.map((article) => ({ ...article, collection: 'blog' as Collection })),
  ...notes.map((note) => ({ ...note, collection: 'notes' as Collection })),
]
  .map(({ collection, slug, title, date, lang, locked }) => ({
    path: articlePath(collection, slug),
    title,
    lang,
    day: new Date(date),
    /** Where it is kept, and the colour of its petal. */
    shelf: collection === 'blog' ? 'Blog' : 'Notes',
    hue: collection === 'blog' ? 0 : 1,
    locked: !!locked,
  }))
  .sort((a, b) => a.day.getTime() - b.day.getTime());
