import { defineConfig } from 'vite';
import { published } from './src/config/sites.mjs';
import { mockApiPlugin } from './scripts/api/mock.mjs';
import { repoRoot } from './scripts/content/paths.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
import { pagefindPlugin } from './scripts/content/pagefind.mjs';
import { privatePlugin } from './scripts/content/private.mjs';
import { sharePlugin } from './scripts/content/share.mjs';
import { sitemapPlugin } from './scripts/content/sitemap.mjs';
import { sideSite } from './scripts/side-site.mjs';

// The notes are the wiki: one collection, at the root of a site of its own.
const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  reader: 'WikiNote.tsx',
  share: true,
  lockedDirectory: 'content/locked/notes',
  lockedLevels: 'content/locked/access.yml',
});
// The text of locked ones, for the sign-in service, beside the blog's, which is built first.
const privateNotes = privatePlugin([notes.api], { directory: '../dist-private/wiki' });

export default defineConfig(
  sideSite('wiki', {
    port: 5183,
    files: ['images/share/notes'],
    plugins: [
      notes,
      sharePlugin([notes.api], {
        siteUrl: published.wiki,
        site: 'wiki',
        name: 'Alicia’s Wiki',
        title: 'Alicia’s Wiki',
        lockedReader: '../src/content/locked/LockedArticle.tsx',
      }),
      sitemapPlugin([notes.api], published.wiki),
      pagefindPlugin(notes.api),
      privateNotes,
      // The dev server signs readers in itself, with made-up ones.
      mockApiPlugin(privateNotes.api),
    ],
  }),
);
