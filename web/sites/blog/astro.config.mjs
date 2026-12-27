import { blogFeed } from '../../src/config/feeds.mjs';
import { published } from '../../src/config/sites.mjs';
import { mockApiPlugin } from '../../scripts/api/mock.mjs';
import { repoRoot } from '../../scripts/content/paths.mjs';
import { articlesPlugin } from '../../scripts/content/plugin.mjs';
import { privatePlugin } from '../../scripts/content/private.mjs';
import { sitemapPlugin } from '../../scripts/content/sitemap.mjs';
import { clientBuild, site } from '../../scripts/site.mjs';

const posts = articlesPlugin({
  collection: 'blog',
  sourceRoot: repoRoot,
  directory: 'content/blog',
  moduleId: 'virtual:articles',
  feed: blogFeed,
  share: true,
  lockedDirectory: 'content/locked/blog',
  lockedLevels: 'content/locked/access.yml',
  publicLog: true,
});
// Site search finds the notes too.
const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
});
const privatePosts = privatePlugin([posts.api], { directory: '../../dist-private' });

export default site('blog', {
  port: 5193,
  documents: posts.api,
  files: ['images/share/blog', 'giscus'],
  plugins: [
    posts,
    notes,
    clientBuild(sitemapPlugin([posts.api], published.blog)),
    clientBuild(privatePosts),
    mockApiPlugin(privatePosts.api),
  ],
});
