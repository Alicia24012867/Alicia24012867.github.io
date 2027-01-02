import { createReadStream } from 'node:fs';
import { copyFile, mkdir, stat, utimes } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { titlesModule } from '../content/modules.mjs';
import { buildDocumentCatalog } from './catalog.mjs';
import { prepareDocuments } from './pdf.mjs';

const listing = 'virtual:documents';
const titles = listing + '/titles';
const links = listing + '/links';
const types = {
  '.pdf': 'application/pdf',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
};

const linkTo = ({ title, date, section, authors, venue, position, latex, share }) => ({
  title,
  date,
  section,
  authors,
  venue,
  position,
  latex: latex?.url ?? '',
  path: share.path,
});

/** With `elsewhere` the site only leads to the documents, and gets none of their files. */
export function documentsPlugin({
  sourceRoot,
  directory = 'content/docs',
  elsewhere = false,
} = {}) {
  let root, publicDir, cacheDir, catalog, prepared;
  const watched = new Set();
  function invalidate() {
    watched.clear();
    catalog = prepared = undefined;
  }
  const owns = (file) => file.startsWith(root + path.sep) || file === root;
  const readCatalog = () =>
    (catalog ??= buildDocumentCatalog(root, (file) => watched.add(file), publicDir));
  const read = () => (prepared ??= prepareDocuments(readCatalog(), cacheDir));
  return {
    name: 'local-documents',
    api: { collection: 'docs', readCatalog, prepare: read },
    configResolved(config) {
      root = path.resolve(config.root, sourceRoot ?? '.', directory);
      publicDir = config.publicDir;
      cacheDir = path.join(config.cacheDir, 'documents');
    },
    watchChange(file) {
      if (owns(file)) invalidate();
    },
    resolveId(id) {
      return [listing, titles, links].includes(id) ? '\0' + id : null;
    },
    async load(id) {
      if (![listing, titles, links].some((one) => id === '\0' + one)) return null;
      if (id === '\0' + listing && this.environment.name === 'client')
        throw new Error('文档正文只能在服务端读取，请在浏览器里使用 virtual:documents/titles');
      const current = readCatalog();
      for (const file of watched) this.addWatchFile(file);
      if (id === '\0' + titles) return titlesModule(current);
      if (id === '\0' + links)
        return 'export default ' + JSON.stringify(current.articles.map(linkTo)) + ';';
      return 'export default ' + JSON.stringify((await read()).documents) + ';';
    },
    async writeBundle({ dir }) {
      if (elsewhere || this.environment.name !== 'client') return;
      const { files } = await read();
      for (const [url, { file, mtime }] of files) {
        const target = path.join(dir, decodeURIComponent(url));
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(file, target);
        if (mtime) await utimes(target, mtime, mtime);
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const { pathname } = new URL(req.url, 'http://localhost');
          const ours = /\.(?:pdf|tex|zip|tgz|tar\.gz)$|^\/assets\/(?:first-page\.|text\.|pdfjs-)/;
          if (elsewhere || !ours.test(pathname)) return next();
          const entry = (await read()).files.get(pathname);
          if (!entry) return next();
          res.setHeader(
            'Content-Type',
            types[path.extname(pathname)] ?? 'application/octet-stream',
          );
          res.setHeader('Content-Length', (await stat(entry.file)).size);
          res.setHeader(
            'Cache-Control',
            entry.mtime ? 'no-cache' : 'public, max-age=31536000, immutable',
          );
          if (req.method === 'HEAD') return res.end();
          await pipeline(createReadStream(entry.file), res);
        } catch (error) {
          next(error);
        }
      });
      server.watcher.add(root);
      const reload = (file) => {
        if (!owns(file)) return;
        invalidate();
        for (const [id, module] of server.moduleGraph.idToModuleMap)
          if ([listing, titles, links].some((one) => id === '\0' + one))
            server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', reload).on('change', reload).on('unlink', reload);
      server.httpServer?.once('close', () => {
        server.watcher.off('add', reload).off('change', reload).off('unlink', reload);
      });
    },
  };
}
