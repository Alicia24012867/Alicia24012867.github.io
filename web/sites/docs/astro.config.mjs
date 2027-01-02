import { published } from '../../src/config/sites.mjs';
import { repoRoot } from '../../scripts/content/paths.mjs';
import { searchPlugin, documentPages } from '../../scripts/content/search.mjs';
import { sitemapPlugin } from '../../scripts/content/sitemap.mjs';
import { documentsPlugin } from '../../scripts/documents/plugin.mjs';
import { clientBuild, site } from '../../scripts/site.mjs';

const documents = documentsPlugin({ sourceRoot: repoRoot, directory: 'content/docs' });

export default site('docs', {
  port: 5203,
  documents: documents.api,
  plugins: [
    documents,
    clientBuild(
      searchPlugin(async () => ({
        docs: documentPages((await documents.api.prepare()).documents),
      })),
    ),
    clientBuild(sitemapPlugin([documents.api], published.docs)),
  ],
});
