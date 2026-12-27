import { existsSync } from 'node:fs';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { searchForWorkspaceRoot } from 'vite';
import { published } from '../src/config/sites.mjs';
import { contentRoot, webRoot } from './content/paths.mjs';
import { placeDocuments, serveDocuments } from './content/routes.mjs';
import { requireSiteCard } from './share/spec.mjs';
import { hoverForPointers } from './hover.mjs';
import { openingMarkup } from './opening.mjs';
import { copySiteFiles, fontsOriginOf, publicDir, sharedFonts } from './site-files.mjs';

// Astro runs Vite for the renderer too. Only the browser build writes published files.
export const clientBuild = (plugin) => ({
  ...plugin,
  applyToEnvironment: (environment) => environment.name === 'client',
});

/**
 * Puts the styles of each page with an opening behind it: styles in the head would hold it back,
 * and there they hold back only what comes after them.
 */
async function openFirst(root) {
  const names = await readdir(root, { recursive: true });
  const pages = names.filter((name) => name.endsWith('.html') && !/^(?:blog|wiki)\//.test(name));
  await Promise.all(
    pages.map(async (page) => {
      const file = path.join(root, page);
      const html = await readFile(file, 'utf8');
      if (!html.includes(openingMarkup)) return;
      const styles = html.match(/<link rel="stylesheet" href="[^"]+">/g) ?? [];
      const head = styles.reduce((rest, style) => rest.replace(style, ''), html);
      await writeFile(
        file,
        head.replace(openingMarkup, () => openingMarkup + styles.join('')),
      );
    }),
  );
}

export function site(name, { port, files = [], plugins, documents }) {
  const side = name !== 'home';
  const outDir = path.join(webRoot, 'dist', side ? name : '');
  let origin;
  return defineConfig({
    site: published[name],
    srcDir: '.',
    publicDir,
    outDir,
    cacheDir: path.join(webRoot, 'node_modules', '.astro-' + name),
    output: 'static',
    trailingSlash: 'always',
    build: { format: 'directory', assets: 'assets', inlineStylesheets: 'never' },
    devToolbar: { enabled: false },
    prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
    server: { host: '127.0.0.1', port, headers: { 'Access-Control-Allow-Origin': '*' } },
    integrations: [
      react(),
      {
        name: 'site-files',
        hooks: {
          'astro:server:setup'({ server }) {
            if (documents) server.middlewares.use(serveDocuments(documents));
          },
          async 'astro:build:start'() {
            if (side || !existsSync(outDir)) return;
            // Keep the blog and wiki intact when the homepage is built after them.
            const kept = new Set(['blog', 'wiki']);
            const entries = await readdir(outDir);
            await Promise.all(
              entries
                .filter((entry) => !kept.has(entry))
                .map((entry) => rm(path.join(outDir, entry), { recursive: true, force: true })),
            );
          },
          async 'astro:build:done'() {
            if (!side) return openFirst(outDir);
            await placeDocuments(outDir, documents.readCatalog().articles);
            const names = await readdir(outDir, { recursive: true });
            const texts = await Promise.all(
              names
                .filter((file) => /\.(html|js)$/.test(file))
                .map((file) => readFile(path.join(outDir, file), 'utf8')),
            );
            await copySiteFiles(outDir, files, texts, origin);
          },
        },
      },
    ],
    vite: {
      envDir: webRoot,
      envPrefix: 'VITE_',
      define: {
        'import.meta.env.VITE_SITE': JSON.stringify(name),
        'import.meta.env.VITE_SITE_CARD': JSON.stringify(
          requireSiteCard({ publicRoot: publicDir, site: name }).url,
        ),
        'import.meta.env.VITE_BUILT_YEAR': JSON.stringify(String(new Date().getFullYear())),
      },
      cacheDir: path.join(webRoot, 'node_modules', '.vite-' + name),
      build: { emptyOutDir: side },
      css: { postcss: { plugins: [hoverForPointers()] } },
      server: { fs: { allow: [searchForWorkspaceRoot(webRoot), contentRoot] } },
      plugins: [
        ...plugins,
        side && sharedFonts(),
        {
          name: 'site-output',
          configResolved(config) {
            origin = fontsOriginOf(config.mode);
          },
          configEnvironment(environment) {
            if (environment === 'client')
              return {
                build: {
                  copyPublicDir: !side,
                  manifest: true,
                  // Paint waits outside the styles, so that it never holds up the words.
                  assetsInlineLimit: (file) => (file.endsWith('.avif') ? false : undefined),
                },
              };
          },
        },
      ],
    },
  });
}
