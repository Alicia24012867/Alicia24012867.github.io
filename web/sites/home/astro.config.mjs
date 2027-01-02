import { loadEnv } from 'vite';
import { published, wikiUrl } from '../../src/config/sites.mjs';
import { mockApiPlugin } from '../../scripts/api/mock.mjs';
import { movedPlugin } from '../../scripts/content/moved.mjs';
import { repoRoot, webRoot } from '../../scripts/content/paths.mjs';
import { articlesPlugin } from '../../scripts/content/plugin.mjs';
import { privatePlugin } from '../../scripts/content/private.mjs';
import { searchPlugin, articlePages, extraPages } from '../../scripts/content/search.mjs';
import { sitemapPlugin } from '../../scripts/content/sitemap.mjs';
import { documentsPlugin } from '../../scripts/documents/plugin.mjs';
import { clientBuild, site } from '../../scripts/site.mjs';

// Posts, notes and documents are pages of the blog, the wiki and docs (sites/blog, sites/wiki,
// sites/docs).
// Here they are only found and linked to. The locked posts are known too, by their titles.
const posts = articlesPlugin({
  collection: 'blog',
  sourceRoot: repoRoot,
  directory: 'content/blog',
  moduleId: 'virtual:articles',
  lockedDirectory: 'content/locked/blog',
  lockedLevels: 'content/locked/access.yml',
  publicLog: true,
});
const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
});
const documents = documentsPlugin({
  sourceRoot: repoRoot,
  directory: 'content/docs',
  elsewhere: true,
});
const wikiTarget =
  process.env.VITE_WIKI_URL || loadEnv('production', webRoot, 'VITE_').VITE_WIKI_URL || wikiUrl;

export default site('home', {
  port: 5173,
  plugins: [
    posts,
    notes,
    documents,
    clientBuild(
      searchPlugin(() => ({ blog: articlePages(posts.api), wiki: articlePages(notes.api) })),
    ),
    clientBuild(sitemapPlugin([], published.home, extraPages)),
    // The notes were pages of this site. The old addresses of the posts are the server's to send on
    // (deploy/caddy/nymphilia.caddy), since the feeds were among them.
    clientBuild(movedPlugin(notes.api, { from: '/notes/', to: wikiTarget })),
    // For the guestbook, which can be tried with the blog API (docs/api/README.md).
    mockApiPlugin(privatePlugin([]).api),
  ],
});
