import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { searchForWorkspaceRoot } from 'vite';
import { published } from '../src/config/sites.mjs';
import { contentRoot, webRoot } from './content/paths.mjs';
import { requireSiteCard } from './share/spec.mjs';
import { hoverForPointers } from './hover.mjs';
import { copySiteFiles, fontsOriginOf, publicDir, sharedFonts } from './site-files.mjs';

// Astro runs Vite for the renderer too. Only the browser build writes published files.
export const clientBuild = (plugin) => ({
  ...plugin,
  applyToEnvironment: (environment) => environment.name === 'client',
});

export function site(name, { port, files = [], plugins }) {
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
          async 'astro:build:done'() {
            if (!side) return;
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
              return { build: { copyPublicDir: !side, manifest: true } };
          },
        },
      ],
    },
  });
}
