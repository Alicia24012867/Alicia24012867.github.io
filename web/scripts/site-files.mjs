import { cp, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv } from 'vite';
import { published } from '../src/config/sites.mjs';
import { webRoot } from './content/paths.mjs';

export const publicDir = path.join(webRoot, 'public');
const defaultFontsOrigin = new URL(published.home).origin;
export const fontsOriginOf = (mode) =>
  new URL(loadEnv(mode, webRoot, 'VITE_').VITE_HOME_URL || published.home).origin;
const rewriteFontCss = (css, origin) =>
  css.replace(/url\((['"]?)(?:\.\.)?\/fonts\//g, `url($1${origin}/fonts/`);

/**
 * Fonts are published once on the homepage's site (dist/fonts/) with CORS enabled and reused by
 * the blog and wiki, avoiding three duplicate copies in the release and letting browsers share
 * one font cache across all three subdomains.
 */
export function sharedFonts() {
  let origin = defaultFontsOrigin;
  return {
    name: 'side-site-shared-fonts',
    apply: /** @type {const} */ ('build'),
    configResolved(config) {
      origin = fontsOriginOf(config.mode);
    },
    transformIndexHtml: {
      order: /** @type {const} */ ('post'),
      handler(html) {
        const rewritten = html.replaceAll('href="/fonts/', `href="${origin}/fonts/`);
        if (rewritten === html) return html;
        return rewritten.replace(
          /(<link\s+rel="preload"\s+href="[^"]*\/fonts\/)/,
          `<link rel="preconnect" href="${origin}" crossorigin />\n    $1`,
        );
      },
    },
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'asset' || !output.fileName.endsWith('.css')) continue;
        output.source = rewriteFontCss(String(output.source), origin);
      }
    },
  };
}

// Only copy pictures named by this site's pages or scripts.
export async function copySiteFiles(outDir, files, texts, origin) {
  const shared = [
    'favicon.svg',
    'apple-touch-icon.png',
    // For reading offline (src/offline.ts).
    'sw.js',
    'offline.html',
    ...files,
  ];
  const named = texts
    .flatMap((text) => String(text).match(/(?<=\/)images\/[\w./%-]+\.\w+/g) ?? [])
    .map((name) => decodeURIComponent(name))
    .filter((name) => !files.some((folder) => name.startsWith(folder + '/')));
  await Promise.all(
    [...shared, ...new Set(named)].map((name) =>
      cp(path.join(publicDir, name), path.join(outDir, name), { recursive: true }),
    ),
  );
  const rewrite = async (file, transform) => {
    const target = path.join(outDir, file);
    await writeFile(target, transform(await readFile(target, 'utf8')));
  };
  await rewrite('offline.html', (html) => rewriteFontCss(html, origin));
  if (files.includes('giscus'))
    await rewrite('giscus/shared.css', (css) => rewriteFontCss(css, origin));
  if (origin !== defaultFontsOrigin)
    await rewrite('sw.js', (source) =>
      source.replace(
        `const sharedFontOrigin = '${defaultFontsOrigin}';`,
        `const sharedFontOrigin = '${origin}';`,
      ),
    );
}
