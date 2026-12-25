import { cp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { searchForWorkspaceRoot } from 'vite';
import { contentRoot, webRoot } from './content/paths.mjs';
import { hoverForPointers } from './hover.mjs';
import { notFoundPlugin } from './not-found.mjs';
import { openingPlugin } from './opening.mjs';

const publicDir = path.join(webRoot, 'public');

/**
 * The files in public/ are the homepage's. A side site gets those that every page needs, the
 * `files` it asks for, and any picture its own pages name. Its first page is there for unknown
 * addresses too, where it says that it has nothing by that name.
 * @param {string} outDir
 * @param {string[]} files
 */
function ownFiles(outDir, files) {
  return {
    name: 'side-site-files',
    apply: /** @type {const} */ ('build'),
    /** @param {unknown} _options @param {import('vite').Rolldown.OutputBundle} bundle */
    async writeBundle(_options, bundle) {
      const shared = [
        'fonts',
        'favicon.svg',
        'apple-touch-icon.png',
        // For reading offline (src/offline.ts).
        'sw.js',
        'offline.html',
        ...files,
      ];
      const named = Object.values(bundle)
        .map((file) =>
          file.type === 'chunk' ? file.code : file.fileName.endsWith('.html') ? file.source : '',
        )
        .flatMap((text) => String(text).match(/(?<=\/)images\/[\w./%-]+\.\w+/g) ?? [])
        .map((name) => decodeURIComponent(name))
        .filter((name) => !files.some((folder) => name.startsWith(folder + '/')));
      await Promise.all(
        [...shared, ...new Set(named)].map((name) =>
          cp(path.join(publicDir, name), path.join(outDir, name), { recursive: true }),
        ),
      );
      const page = bundle['index.html'];
      if (page?.type !== 'asset') throw new Error('The site has no first page');
      await writeFile(
        path.join(outDir, '404.html'),
        String(page.source)
          .replace(/\n\s*<link rel="canonical"[^>]*>/, '')
          .replace('</title>', '</title>\n    <meta name="robots" content="noindex" />'),
      );
    },
  };
}

/**
 * The blog and the wiki are sites of their own beside the homepage: the pages of each are in the
 * folder of its name, here and in the build, which the server has at an address of its own
 * (deploy/caddy/nymphilia.caddy).
 * @param {'blog' | 'wiki'} name
 * @param {{ port: number, files?: string[], input?: Record<string, string>, plugins: import('vite').PluginOption[] }} options
 * `port` is the dev server's; the preview of the build is at the one a thousand below.
 */
export function sideSite(name, { port, files = [], input, plugins }) {
  const outDir = path.join(webRoot, 'dist', name);
  return {
    root: path.join(webRoot, name),
    plugins: [
      react(),
      notFoundPlugin({ source: 'index.html' }),
      ...plugins,
      openingPlugin(),
      ownFiles(outDir, files),
    ],
    define: { 'import.meta.env.VITE_SITE': JSON.stringify(name) },
    base: '/',
    appType: /** @type {const} */ ('mpa'),
    publicDir,
    cacheDir: path.join(webRoot, `node_modules/.vite-${name}`),
    css: { postcss: { plugins: [hoverForPointers()] } },
    server: { port, fs: { allow: [searchForWorkspaceRoot(webRoot), contentRoot] } },
    preview: { port: port - 1000 },
    build: {
      outDir,
      emptyOutDir: true,
      copyPublicDir: false,
      manifest: true,
      // As on the homepage: paint waits outside the styles.
      assetsInlineLimit: (/** @type {string} */ file) =>
        file.endsWith('.avif') ? false : undefined,
      ...(input && { rolldownOptions: { input } }),
    },
  };
}
