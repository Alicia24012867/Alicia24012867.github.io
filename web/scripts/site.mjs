import { createHash } from 'node:crypto';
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
 * Bundles each page's synchronous page-specific CSS links into a single hashed file in exact
 * cascade order, while keeping global.css (shared site-wide), katex.css (shared across math
 * pages), and deferred slices.css intact. Also drops hoisted island CSS that a page never uses.
 */
async function bundlePageStyles(root, siteName) {
  const names = await readdir(root, { recursive: true });
  const pages = names.filter((name) => {
    if (!name.endsWith('.html')) return false;
    if (siteName === 'home' && /^(?:blog|wiki|notes)\//.test(name)) return false;
    if (siteName === 'blog' && name.startsWith('admin/')) return false;
    return true;
  });
  const cssCache = new Map();
  const readCss = async (href) => {
    if (!cssCache.has(href))
      cssCache.set(href, await readFile(path.join(root, href.slice(1)), 'utf8'));
    return cssCache.get(href);
  };
  const written = new Map();

  for (const page of pages) {
    const file = path.join(root, page);
    let html = await readFile(file, 'utf8');
    const tags = html.match(/<link rel="stylesheet" href="\/assets\/[^"]+\.css">/g) ?? [];
    const mergeable = [];
    const drop = new Set();
    for (const tag of tags) {
      const href = tag.match(/href="([^"]+)"/)[1];
      if (/^\/assets\/(?:global|katex\.min|slices)\./.test(href)) continue;
      if (
        siteName === 'blog' &&
        /^\/assets\/album-/.test(href) &&
        !html.includes('AlbumPostReader')
      ) {
        drop.add(tag);
        continue;
      }
      if (
        siteName === 'wiki' &&
        /^\/assets\/petals-/.test(href) &&
        !html.includes('class="petals"')
      ) {
        drop.add(tag);
        continue;
      }
      mergeable.push({ tag, href });
    }
    if (!drop.size && mergeable.length < 2) continue;

    for (const tag of drop) html = html.replace(tag, '');
    if (mergeable.length >= 2) {
      const key = mergeable.map((item) => item.href).join('|');
      let mergedHref = written.get(key);
      if (!mergedHref) {
        const parts = await Promise.all(mergeable.map((item) => readCss(item.href)));
        const combined = parts.join('\n');
        const hash = createHash('sha256').update(combined).digest('hex').slice(0, 8);
        mergedHref = `/assets/page.${hash}.css`;
        await writeFile(path.join(root, mergedHref.slice(1)), combined);
        written.set(key, mergedHref);
      }
      const [first, ...rest] = mergeable;
      html = html.replace(first.tag, `<link rel="stylesheet" href="${mergedHref}">`);
      for (const item of rest) html = html.replace(item.tag, '');
    }
    await writeFile(file, html);
  }
}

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
            if (!side) {
              await bundlePageStyles(outDir, name);
              return openFirst(outDir);
            }
            await placeDocuments(outDir, documents.readCatalog().articles);
            await bundlePageStyles(outDir, name);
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
                  rolldownOptions: {
                    output: {
                      codeSplitting: {
                        groups: [
                          {
                            name: 'react-vendor',
                            priority: 30,
                            test: /node_modules\/(?:react|react-dom|scheduler)\//,
                          },
                          {
                            name: 'shell',
                            priority: 20,
                            test: /(?:node_modules\/astro\/dist\/(?:transitions|prefetch|virtual-modules)|\/src\/(?:layouts\/eachPage|components\/petals\/click|platform|theme|navigation|passage|clockStrip|offline)\.|\/src\/content\/(?:day|sort|urls|language|title)\.|\/src\/config\/(?:sharing|sites|sections|profile|features|feeds|links|album)\.|vite\/preload-helper)/,
                          },
                          {
                            name: 'ui-shared',
                            priority: 15,
                            test: /\/src\/(?:components\/Icon|hooks\/useLingering|api\/client|content\/(?:ReadingPage|ArticleTags|Marked|ArticleMeta|ArticleHeader|MissingDocument|Entry))\./,
                          },
                          ...(!side
                            ? [
                                {
                                  name: 'home-sky',
                                  priority: 18,
                                  test: /\/src\/sky\/(?:paintedSky|clock|weather|moon|showers|shore|hours|forecast|seasons|air|framed|sky|SkyDial)\./,
                                },
                              ]
                            : []),
                        ],
                      },
                    },
                  },
                },
              };
          },
        },
      ],
    },
  });
}
