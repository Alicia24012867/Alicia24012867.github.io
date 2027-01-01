import { createHash } from 'node:crypto';
import { mkdir, rename, rmdir } from 'node:fs/promises';
import path from 'node:path';

// Astro treats # and ? as URL delimiters and decodes escapes such as a literal "%20".
// Give these documents a temporary route no source can occupy (catalogs skip leading _).
// Keep locked names out of the prerenderer's progress and error messages as well.
function route(slug, locked) {
  return locked || /[%?#]/.test(slug)
    ? '_article-' + createHash('sha256').update(slug).digest('hex')
    : slug;
}

export function documentPaths(listed, unlisted) {
  return [...listed, ...unlisted.map((slug) => ({ slug, locked: true }))].map(
    ({ slug, locked }) => ({
      params: { slug: route(slug, locked) },
      props: { slug },
    }),
  );
}

// Put just the finished HTML at its real address. A document may have children there too.
export async function placeDocuments(root, articles) {
  for (const { slug, locked, pdf } of articles) {
    const name = route(slug, locked);
    if (name === slug) continue;
    const from = path.join(root, name);
    const to = path.join(root, slug);
    try {
      await mkdir(to, { recursive: true });
      await rename(path.join(from, 'index.html'), path.join(to, 'index.html'));
      if (pdf) {
        await mkdir(path.join(to, 'read'), { recursive: true });
        await rename(path.join(from, 'read/index.html'), path.join(to, 'read/index.html'));
        await rmdir(path.join(from, 'read'));
      }
      await rmdir(from);
    } catch (error) {
      if (locked) throw new Error('无法写入私密文章的页面');
      throw error;
    }
  }
}

// In development the browser still asks for the real address. Leave ordinary routes to Astro.
export function serveDocuments({ readCatalog }) {
  let previous;
  const routes = new Map();
  return (req, _res, next) => {
    const { pathname, search } = new URL(req.url, 'http://localhost');
    if (!pathname.endsWith('/') && !pathname.endsWith('/index.html')) return next();
    const catalog = readCatalog();
    if (catalog !== previous) {
      routes.clear();
      for (const { slug, locked, share, pdf } of catalog.articles) {
        const name = route(slug, locked);
        const target = name === slug ? share.path : '/' + name + '/';
        routes.set(share.path, target);
        if (pdf) routes.set(share.path + 'read/', target + 'read/');
      }
      previous = catalog;
    }
    const target = routes.get(pathname.replace(/index\.html$/, ''));
    if (target) req.url = target + search;
    next();
  };
}
