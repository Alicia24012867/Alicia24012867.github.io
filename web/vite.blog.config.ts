import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { featuresOn } from './src/config/feature-flags.mjs';
import { blogFeed } from './src/config/feeds.mjs';
import { published } from './src/config/sites.mjs';
import { mockApiPlugin } from './scripts/api/mock.mjs';
import { repoRoot } from './scripts/content/paths.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
import { privatePlugin } from './scripts/content/private.mjs';
import { sharePlugin } from './scripts/content/share.mjs';
import { sitemapPlugin } from './scripts/content/sitemap.mjs';
import { sideSite } from './scripts/side-site.mjs';

// The posts are the blog, at the root of a site of its own. Documents live beside web/, in the
// repository's content folder; locked ones come from a private repository, checked out at
// content/locked, whose access.yml names their levels.
const posts = articlesPlugin({
  collection: 'blog',
  sourceRoot: repoRoot,
  directory: 'content/blog',
  moduleId: 'virtual:articles',
  feed: blogFeed,
  share: true,
  reader: 'ArticleReader.tsx',
  lockedDirectory: 'content/locked/blog',
  lockedLevels: 'content/locked/access.yml',
});
// Its search finds the notes too.
const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  linksOnly: true,
});
// Every page, and locked documents in plain form, for the blog API: written to dist-private/.
const privateDocuments = privatePlugin([posts.api], { directory: '../dist-private' });

export default defineConfig(({ mode }) =>
  sideSite('blog', {
    port: 5193,
    files: ['images/share/blog', 'giscus'],
    input: {
      blog: resolve(import.meta.dirname, 'blog/index.html'),
      // The blog's own admin page, once anything uses the blog API.
      ...(featuresOn(loadEnv(mode, import.meta.dirname, 'VITE_').VITE_FEATURES).size && {
        admin: resolve(import.meta.dirname, 'blog/admin/index.html'),
      }),
    },
    plugins: [
      posts,
      notes,
      sharePlugin([posts.api], {
        siteUrl: published.blog,
        site: 'blog',
        name: 'Alicia’s Blog',
        title: 'Alicia’s Blog',
        lockedReader: '../src/content/locked/LockedArticle.tsx',
      }),
      sitemapPlugin([posts.api], published.blog),
      privateDocuments,
      // The dev server answers /api itself, or passes it to the backend that BLOG_API names.
      mockApiPlugin(privateDocuments.api),
    ],
  }),
);
