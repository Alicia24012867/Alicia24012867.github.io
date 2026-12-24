import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { featuresOn } from './src/config/feature-flags.mjs';
import { blogFeed } from './src/config/feeds.mjs';
import { wikiUrl } from './src/config/sites.mjs';
import { mockApiPlugin } from './scripts/api/mock.mjs';
import { movedPlugin } from './scripts/content/moved.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
import { contentRoot, repoRoot } from './scripts/content/paths.mjs';
import { privatePlugin } from './scripts/content/private.mjs';
import { notFoundPlugin } from './scripts/not-found.mjs';
import { musicPlugin } from './scripts/music.mjs';
import { hoverForPointers } from './scripts/hover.mjs';
import { openingPlugin } from './scripts/opening.mjs';
import { sitemapPlugin } from './scripts/content/sitemap.mjs';
import { sharePlugin } from './scripts/content/share.mjs';

// Documents live beside web/, in the repository's content folder. Locked documents come from
// a private repository, checked out at content/locked, whose access.yml names their levels.
const blog = articlesPlugin({
  sourceRoot: repoRoot,
  directory: 'content/blog',
  feed: blogFeed,
  share: true,
  reader: 'src/blog/ArticleReader.tsx',
  lockedDirectory: 'content/locked/blog',
  lockedLevels: 'content/locked/access.yml',
});
// The notes are pages of the wiki (vite.wiki.config.ts). Here they are only found and linked to.
const notes = articlesPlugin({
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  basePath: '/',
});
// Every page, and locked documents in plain form, for the blog API: written to dist-private/.
const privateDocuments = privatePlugin([blog.api]);
const extraPages = ['/about/', '/desk/', '/guestbook/', '/observatory/', '/sky/'];

// The homepage's site, at the domain root. The wiki is built into dist/wiki/ after it.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    notFoundPlugin(),
    blog,
    notes,
    sharePlugin([blog.api], {
      siteUrl: blogFeed.siteUrl,
      extraPages,
      lockedReader: 'src/content/locked/LockedArticle.tsx',
    }),
    sitemapPlugin([blog.api], blogFeed.siteUrl, extraPages),
    movedPlugin(notes.api, {
      from: '/notes/',
      to: loadEnv(mode, import.meta.dirname, 'VITE_').VITE_WIKI_URL || wikiUrl,
    }),
    privateDocuments,
    // The dev server answers /api itself, or passes it to the backend that BLOG_API names.
    mockApiPlugin(privateDocuments.api),
    musicPlugin(),
    openingPlugin(),
  ],
  base: '/',
  appType: 'mpa',
  css: { postcss: { plugins: [hoverForPointers()] } },
  // Photos and attachments are served from the content folder, outside web/.
  server: { fs: { allow: [searchForWorkspaceRoot(import.meta.dirname), contentRoot] } },
  build: {
    manifest: true,
    // Paint waits outside the styles, so that it never holds up the words.
    assetsInlineLimit: (file) => (file.endsWith('.avif') ? false : undefined),
    rolldownOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        blog: resolve(import.meta.dirname, 'blog/index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        desk: resolve(import.meta.dirname, 'desk/index.html'),
        guestbook: resolve(import.meta.dirname, 'guestbook/index.html'),
        observatory: resolve(import.meta.dirname, 'observatory/index.html'),
        sky: resolve(import.meta.dirname, 'sky/index.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
        // The blog's own admin page, once anything uses the blog API.
        ...(featuresOn(loadEnv(mode, import.meta.dirname, 'VITE_').VITE_FEATURES).size && {
          admin: resolve(import.meta.dirname, 'admin/index.html'),
        }),
      },
    },
  },
}));
