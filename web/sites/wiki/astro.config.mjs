import { published } from '../../src/config/sites.mjs';
import { mockApiPlugin } from '../../scripts/api/mock.mjs';
import { repoRoot } from '../../scripts/content/paths.mjs';
import { articlesPlugin } from '../../scripts/content/plugin.mjs';
import { privatePlugin } from '../../scripts/content/private.mjs';
import { searchPlugin, articlePages } from '../../scripts/content/search.mjs';
import { sitemapPlugin } from '../../scripts/content/sitemap.mjs';
import { clientBuild, site } from '../../scripts/site.mjs';

const notes = articlesPlugin({
  collection: 'notes',
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  share: true,
  lockedDirectory: 'content/locked/notes',
  lockedLevels: 'content/locked/access.yml',
  publicLog: true,
});
const privateNotes = privatePlugin([notes.api], { directory: '../../dist-private/wiki' });

export default site('wiki', {
  port: 5183,
  documents: notes.api,
  files: ['images/share/notes'],
  plugins: [
    notes,
    clientBuild(searchPlugin(() => ({ wiki: articlePages(notes.api) }))),
    clientBuild(sitemapPlugin([notes.api], published.wiki)),
    clientBuild(privateNotes),
    mockApiPlugin(privateNotes.api),
  ],
});
