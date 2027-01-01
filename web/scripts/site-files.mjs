import { cp, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv } from 'vite';
import { published } from '../src/config/sites.mjs';
import { webRoot } from './content/paths.mjs';

export const publicDir = path.join(webRoot, 'public');
const defaultFontsOrigin = new URL(published.home).origin;
export const fontsOriginOf = (mode) =>
  new URL(loadEnv(mode, webRoot, 'VITE_').VITE_HOME_URL || published.home).origin;

/**
 * The numbered slices of the two Chinese families, ten megabytes of them, are published once, on
 * the homepage's site with CORS enabled, for all four sites. The few fonts that a page
 * always needs come from its own site: another one would first have to be connected to.
 */
export function sharedFonts() {
  let origin = defaultFontsOrigin;
  return {
    name: 'side-site-shared-fonts',
    apply: /** @type {const} */ ('build'),
    configResolved(config) {
      origin = fontsOriginOf(config.mode);
    },
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'asset' || !output.fileName.endsWith('.css')) continue;
        output.source = String(output.source).replace(
          /url\((['"]?)(?=\/fonts\/[\w-]+\/\d+\.woff2)/g,
          `url($1${origin}`,
        );
      }
    },
  };
}

// Only copy the pictures and the documents' own small fonts that this site's pages or scripts name.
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
    .flatMap(
      (text) => String(text).match(/(?<=\/)(?:images|fonts\/words)\/[\w./%!'()*-]+\.\w+/g) ?? [],
    )
    .filter((name) => !name.endsWith('.pdf'))
    .map((name) => decodeURIComponent(name))
    .filter((name) => !files.some((folder) => name.startsWith(folder + '/')));
  await cp(path.join(publicDir, 'fonts'), path.join(outDir, 'fonts'), {
    recursive: true,
    filter: (file) => !/fandol-kai|[\\/](?:\d[^\\/]*|words)$/.test(file),
  });
  await Promise.all(
    [...shared, ...new Set(named)].map((name) =>
      cp(path.join(publicDir, name), path.join(outDir, name), { recursive: true }),
    ),
  );
  const rewrite = async (file, transform) => {
    const target = path.join(outDir, file);
    await writeFile(target, transform(await readFile(target, 'utf8')));
  };
  if (origin !== defaultFontsOrigin)
    await rewrite('sw.js', (source) =>
      source.replace(
        `const sharedFontOrigin = '${defaultFontsOrigin}';`,
        `const sharedFontOrigin = '${origin}';`,
      ),
    );
}
