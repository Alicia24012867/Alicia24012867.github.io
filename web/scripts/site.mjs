import { existsSync, readFileSync } from 'node:fs';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import react from '@astrojs/react';
import { getContainerRenderer } from '@astrojs/react/container-renderer';
import { defineConfig } from 'astro/config';
import { searchForWorkspaceRoot } from 'vite';
import { published } from '../src/config/sites.mjs';
import { contentRoot, webRoot } from './content/paths.mjs';
import { placeDocuments, serveDocuments } from './content/routes.mjs';
import { requireSiteCard } from './share/spec.mjs';
import { hoverForPointers } from './hover.mjs';
import { katexFonts } from './katex.mjs';
import { filesOnHover, pageStyles, preloadModules, signatureSvg } from './opening.mjs';
import { copySiteFiles, fontsOriginOf, publicDir, sharedFonts } from './site-files.mjs';
import { needsSlices } from './slices.mjs';

// Astro runs Vite for the renderer too. Only the browser build writes published files.
export const clientBuild = (plugin) => ({
  ...plugin,
  applyToEnvironment: (environment) => environment.name === 'client',
});

// Only group modules already used together. The entry scripts still start their own pages.
const codeSplitting = {
  groups: [
    {
      name: 'shared',
      minShareCount: 2,
      test: (id) =>
        /astro\/dist\/prefetch\/|vite\/preload-helper/.test(id) ||
        /src\/(?:clockStrip|navigation|passage|platform|theme|wait)\.ts$/.test(id) ||
        /src\/config\/sites\.mjs$/.test(id) ||
        /src\/(?:layouts\/eachPage|components\/petals\/click)\.ts$/.test(id) ||
        /src\/content\/(?:day|language|sort|urls)\.(?:ts|mjs)$/.test(id),
    },
    { name: 'router', test: /ClientRouter\.astro\?/ },
    { name: 'hours', minShareCount: 2, test: /\/(?:sky\/clock|home\/shore)\.ts$/ },
    { name: 'night', test: /\/(?:home\/moon|sky\/showers)\.ts$/ },
    { name: 'weather', test: /\/(?:home\/paintedSky|sky\/weather)\.ts$/ },
    {
      name: 'react',
      test: (id) =>
        /@astrojs\/react\/dist\/client/.test(id) ||
        /src\/(?:components\/Icon\.tsx|hooks\/useLingering\.ts|api\/client\.ts)$/.test(id),
    },
  ],
};

async function finishPages(root, side, docs) {
  const manifest = await readFile(path.join(root, '.vite/manifest.json'), 'utf8');
  const chunks = JSON.parse(manifest);
  const imports = new Map(
    Object.values(chunks).map((chunk) => [
      '/' + chunk.file,
      (chunk.imports ?? []).map((key) => '/' + chunks[key].file),
    ]),
  );
  const styles = new Map();
  const style = (href) => {
    if (!styles.has(href)) styles.set(href, readFileSync(path.join(root, href), 'utf8'));
    return styles.get(href);
  };
  const names = await readdir(root, { recursive: true });
  const pages = new Map();
  const texts = await Promise.all(
    names
      .filter((name) => /\.(html|js)$/.test(name) && (side || !/^(?:blog|wiki|docs)\//.test(name)))
      .map(async (name) => {
        const file = path.join(root, name);
        const text = await readFile(file, 'utf8');
        if (name.endsWith('.js')) return text;
        const html = filesOnHover(pageStyles(preloadModules(text, imports), style));
        if (docs) pages.set(name, html);
        else if (html !== text) await writeFile(file, html);
        return html;
      }),
  );
  if (docs) await writeDocumentPages(root, pages, docs);
  // A locked document can still name the formula stylesheet in its island props.
  for (const href of styles.keys()) {
    const file = path.basename(href);
    if (!manifest.includes(file) && !texts.some((text) => text.includes(file)))
      await rm(path.join(root, href));
  }
  return texts;
}

async function writeDocumentPages(root, pages, articles) {
  // The router waits for a stylesheet on the next page unless this one names it too.
  const keep = [...pages].some(([page, html]) => needsSlices(html, page, articles));
  const links =
    /<link rel="stylesheet" href="(\/assets\/slices\.[\w-]+\.css)"[^>]*>\s*<noscript><link rel="stylesheet" href="\1"[^>]*><\/noscript>/;
  if (!keep) {
    const sheet = pages.get('index.html').match(links)?.[1];
    if (!sheet) throw new Error('文档首页缺少中文字体样式表，请检查 Page.astro');
    await rm(path.join(root, sheet));
  }
  await Promise.all(
    Array.from(pages, ([page, html]) =>
      writeFile(path.join(root, page), keep ? html : html.replace(links, '')),
    ),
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
    prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
    server: { host: '127.0.0.1', port, headers: { 'Access-Control-Allow-Origin': '*' } },
    integrations: [
      name !== 'docs' && react(),
      {
        name: 'site-files',
        hooks: {
          'astro:config:setup'({ addRenderer }) {
            // The documents use shared components, but never hydrate them.
            if (name === 'docs') {
              const renderer = getContainerRenderer();
              addRenderer({ name: renderer.name, serverEntrypoint: renderer.serverEntrypoint });
            }
          },
          'astro:server:setup'({ server }) {
            if (documents) server.middlewares.use(serveDocuments(documents));
          },
          async 'astro:build:start'() {
            if (side || !existsSync(outDir)) return;
            // Keep the other sites intact when the homepage is built after them.
            const kept = new Set(['blog', 'wiki', 'docs']);
            const entries = await readdir(outDir);
            await Promise.all(
              entries
                .filter((entry) => !kept.has(entry))
                .map((entry) => rm(path.join(outDir, entry), { recursive: true, force: true })),
            );
          },
          async 'astro:build:done'() {
            const articles = documents?.readCatalog().articles;
            const texts = await finishPages(outDir, side, name === 'docs' ? articles : undefined);
            if (!side) return;
            await placeDocuments(outDir, articles);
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
        'import.meta.env.VITE_SIGNATURE': JSON.stringify(signatureSvg),
      },
      cacheDir: path.join(webRoot, 'node_modules', '.vite-' + name),
      build: {
        emptyOutDir: side,
        // Pictures and fonts can be shared by pages that inline their styles.
        assetsInlineLimit: (file) =>
          /\.(?:avif|woff2?|ttf|otf|eot)$/i.test(file) ? false : undefined,
      },
      css: { postcss: { plugins: [hoverForPointers(), katexFonts()] } },
      server: {
        fs: { allow: [searchForWorkspaceRoot(webRoot), ...(name === 'docs' ? [] : [contentRoot])] },
      },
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
                  // A shared entry can export its helpers without a separate forwarding script.
                  rolldownOptions: {
                    preserveEntrySignatures: 'allow-extension',
                    output: { codeSplitting },
                  },
                },
              };
          },
        },
      ],
    },
  });
}
