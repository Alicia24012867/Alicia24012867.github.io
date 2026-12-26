import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { blogFeed } from './src/config/feeds.mjs';
import { published, wikiUrl } from './src/config/sites.mjs';
import { mockApiPlugin } from './scripts/api/mock.mjs';
import { movedPlugin } from './scripts/content/moved.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
import { contentRoot, repoRoot } from './scripts/content/paths.mjs';
import { privatePlugin } from './scripts/content/private.mjs';
import { notFoundPlugin } from './scripts/not-found.mjs';
import { hoverForPointers } from './scripts/hover.mjs';
import { openingPlugin } from './scripts/opening.mjs';
import { sitemapPlugin } from './scripts/content/sitemap.mjs';
import { sharePlugin } from './scripts/content/share.mjs';

// Posts and notes are pages of the blog and of the wiki (vite.blog.config.ts, vite.wiki.config.ts).
// Here they are only found and linked to. The locked posts are known too, by their titles.
const posts = articlesPlugin({
  collection: 'blog',
  sourceRoot: repoRoot,
  directory: 'content/blog',
  moduleId: 'virtual:articles',
  linksOnly: true,
  feed: blogFeed,
  lockedDirectory: 'content/locked/blog',
  lockedLevels: 'content/locked/access.yml',
});
const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  linksOnly: true,
});
const extraPages = ['/about/', '/guestbook/', '/observatory/', '/sky/'];

// The homepage's site, at the domain root. The blog and the wiki are built into dist/blog/ and
// dist/wiki/ after it.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    notFoundPlugin(),
    posts,
    notes,
    sharePlugin([], { siteUrl: published.home, extraPages }),
    sitemapPlugin([], published.home, extraPages),
    // The notes were pages of this site. The old addresses of the posts are the server's to send on
    // (deploy/caddy/nymphilia.caddy), since the feeds were among them.
    movedPlugin(notes.api, {
      from: '/notes/',
      to: loadEnv(mode, import.meta.dirname, 'VITE_').VITE_WIKI_URL || wikiUrl,
    }),
    // For the guestbook, which can be tried with the blog API (docs/api/README.md).
    mockApiPlugin(privatePlugin([]).api),
    openingPlugin(),
  ],
  base: '/',
  appType: 'mpa',
  css: { postcss: { plugins: [hoverForPointers()] } },
  // Photos and attachments are served from the content folder, outside web/.
  server: { fs: { allow: [searchForWorkspaceRoot(import.meta.dirname), contentRoot] } },
  // Match Caddy's CORS header so local multi-site previews share /fonts/ across ports.
  preview: { headers: { 'Access-Control-Allow-Origin': '*' } },
  build: {
    manifest: true,
    // Paint waits outside the styles, so that it never holds up the words.
    assetsInlineLimit: (file) => (file.endsWith('.avif') ? false : undefined),
    rolldownOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        guestbook: resolve(import.meta.dirname, 'guestbook/index.html'),
        observatory: resolve(import.meta.dirname, 'observatory/index.html'),
        sky: resolve(import.meta.dirname, 'sky/index.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
}));
