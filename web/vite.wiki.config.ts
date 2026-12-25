import { defineConfig } from 'vite';
import { published } from './src/config/sites.mjs';
import { repoRoot } from './scripts/content/paths.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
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
    ],
  }),
);
