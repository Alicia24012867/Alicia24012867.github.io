import fs from 'node:fs/promises';
import path from 'node:path';
import * as pagefind from 'pagefind';
import { sharePath } from '../share/spec.mjs';

// We render our own search UI, so drop Pagefind's prebuilt widget assets from the bundle.
const unusedAssets = new Set([
  'pagefind-component-ui.css',
  'pagefind-component-ui.js',
  'pagefind-highlight.js',
  'pagefind-modular-ui.css',
  'pagefind-modular-ui.js',
  'pagefind-ui.css',
  'pagefind-ui.js',
]);

/**
 * Builds a sharded Pagefind index for a collection's public documents in `outputPath`. Locked
 * documents are never indexed. A unified `zh` language mode segments both Chinese and English
 * technical terms into one index regardless of `<html lang="en">`.
 */
export async function buildPagefindIndex(articles, { basePath = '/', outputPath }) {
  const open = articles.filter((article) => !article.locked);
  const { index, errors } = await pagefind.createIndex({ forceLanguage: 'zh' });
  if (errors.length) throw new Error(`Pagefind createIndex failed: ${errors.join('; ')}`);
  try {
    for (const article of open) {
      const content = article.searchText?.trim();
      if (!content) continue;
      const { errors: recordErrors } = await index.addCustomRecord({
        url: sharePath(basePath, article.slug),
        content,
        language: 'zh',
        meta: { slug: article.slug, title: article.title },
      });
      if (recordErrors.length)
        throw new Error(`Pagefind indexing ${article.slug} failed: ${recordErrors.join('; ')}`);
    }
    const { errors: writeErrors } = await index.writeFiles({ outputPath });
    if (writeErrors.length)
      throw new Error(`Pagefind writeFiles failed: ${writeErrors.join('; ')}`);
    await Promise.all(
      [...unusedAssets].map((file) => fs.rm(path.join(outputPath, file), { force: true })),
    );
  } finally {
    await pagefind.close();
  }
}

/** Vite plugin that writes a sharded Pagefind index for `collection` into `<outDir>/pagefind/`. */
export function pagefindPlugin(collection, { directory = 'pagefind' } = {}) {
  let outDir = 'dist';
  return {
    name: `pagefind-${collection.collection}`,
    apply: /** @type {const} */ ('build'),
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async writeBundle() {
      const { articles } = collection.readCatalog();
      await buildPagefindIndex(articles, {
        basePath: collection.basePath,
        outputPath: path.join(outDir, directory),
      });
    },
  };
}
