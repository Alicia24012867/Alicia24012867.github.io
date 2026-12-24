import { cp, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, searchForWorkspaceRoot, type Plugin } from 'vite';
import { wikiUrl } from './src/config/sites.mjs';
import { contentRoot, repoRoot } from './scripts/content/paths.mjs';
import { articlesPlugin } from './scripts/content/plugin.mjs';
import { sharePlugin } from './scripts/content/share.mjs';
import { sitemapPlugin } from './scripts/content/sitemap.mjs';
import { hoverForPointers } from './scripts/hover.mjs';
import { notFoundPlugin } from './scripts/not-found.mjs';
import { openingPlugin } from './scripts/opening.mjs';

const publicDir = resolve(import.meta.dirname, 'public');
const outDir = resolve(import.meta.dirname, 'dist/wiki');

// The notes are the wiki: one collection, at the root of a site of its own.
const notes = articlesPlugin({
  sourceRoot: repoRoot,
  directory: 'content/notes',
  moduleId: 'virtual:notes',
  basePath: '/',
  reader: 'WikiNote.tsx',
  share: true,
  lockedDirectory: 'content/locked/notes',
  lockedLevels: 'content/locked/access.yml',
});

/** Of the files both sites could share, what the wiki shows; and its first page for an unknown
 * address too, where the notes say that there is none (WikiPage.tsx). */
function ownFiles(): Plugin {
  return {
    name: 'wiki-files',
    apply: 'build',
    async writeBundle(_options, bundle) {
      const shared = [
        'fonts',
        'favicon.svg',
        'apple-touch-icon.png',
        'images/share/notes',
        // For reading offline (src/offline.ts).
        'sw.js',
        'offline.html',
      ];
      // The wiki's card, and any picture of the homepage's that a note shows.
      const named = Object.values(bundle)
        .map((file) =>
          file.type === 'chunk' ? file.code : file.fileName.endsWith('.html') ? file.source : '',
        )
        .flatMap((text) => String(text).match(/(?<=\/)images\/[\w./%-]+\.\w+/g) ?? [])
        .map((name) => decodeURIComponent(name))
        .filter((name) => !name.startsWith('images/share/notes/'));
      await Promise.all(
        [...shared, ...new Set(named)].map((name) =>
          cp(resolve(publicDir, name), resolve(outDir, name), { recursive: true }),
        ),
      );
      const page = bundle['index.html'];
      if (page?.type !== 'asset') throw new Error('The wiki has no first page');
      await writeFile(
        resolve(outDir, '404.html'),
        String(page.source)
          .replace(/\n\s*<link rel="canonical"[^>]*>/, '')
          .replace('</title>', '</title>\n    <meta name="robots" content="noindex" />'),
      );
    },
  };
}

export default defineConfig({
  root: resolve(import.meta.dirname, 'wiki'),
  plugins: [
    react(),
    notFoundPlugin({ source: 'index.html' }),
    notes,
    sharePlugin([notes.api], {
      siteUrl: wikiUrl,
      site: 'wiki',
      name: 'Alicia’s Wiki',
      title: 'Alicia’s Wiki',
      lockedReader: '../src/content/locked/LockedArticle.tsx',
    }),
    sitemapPlugin([notes.api], wikiUrl),
    openingPlugin(),
    ownFiles(),
  ],
  define: { 'import.meta.env.VITE_SITE': JSON.stringify('wiki') },
  base: '/',
  appType: 'mpa',
  publicDir,
  cacheDir: resolve(import.meta.dirname, 'node_modules/.vite-wiki'),
  css: { postcss: { plugins: [hoverForPointers()] } },
  server: {
    port: 5183,
    fs: { allow: [searchForWorkspaceRoot(import.meta.dirname), contentRoot] },
  },
  preview: { port: 4183 },
  build: {
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    manifest: true,
    // As on the homepage's site: paint waits outside the styles.
    assetsInlineLimit: (file) => (file.endsWith('.avif') ? false : undefined),
  },
});
