import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildArticleCatalog } from './catalog.mjs';
import {
  articleModule,
  latestModule,
  listingModule,
  lockedPayload,
  recentModule,
  searchModule,
  titlesModule,
} from './modules.mjs';
import { feedHtml, renderFeeds } from './feeds.mjs';
import { readLevels } from './levels.mjs';
import { closeMermaidRenderer, renderStaticMermaid } from './mermaid.mjs';
import { privateName } from './private.mjs';
import { withoutCopies, writePhotoCopy } from './resize.mjs';
import { serveGenerated } from './serve.mjs';
import { feedFormats } from '../../src/config/feeds.mjs';
import { pageName } from '../../src/config/sharing.mjs';
import { collectionById, sharePath, siteCard, summaryShare, skyDigest } from '../share/spec.mjs';

/**
 * The posts or the notes, as `collection` says. `directory`, `lockedDirectory` and `lockedLevels`
 * are paths from `sourceRoot`, the Vite root unless given. `reader` is the module that draws a
 * document page, so its static page can fetch it early.
 * With `linksOnly`, the documents are pages of another site: this one knows their titles and
 * addresses, and ships none of their texts, files or feeds.
 * `lockedDirectory` holds the collection's locked documents and `lockedLevels` the file that
 * names their levels. The built site gives them a page each, without a word of their text: that
 * goes to the sign-in service, in a bundle of its own (private.mjs). Where `publicLog`, the
 * build log never shows which locked document has an error, what it says, its photos or its
 * levels.
 * @param {{ collection?: 'blog' | 'notes', sourceRoot?: string, directory?: string, moduleId?: string, basePath?: string, linksOnly?: boolean, reader?: string, feed?: typeof import('../../src/config/feeds.mjs').blogFeed, share?: boolean, lockedDirectory?: string, lockedLevels?: string, publicLog?: boolean }} options
 */
export function articlesPlugin({
  collection = 'blog',
  sourceRoot,
  directory = 'content/blog',
  moduleId = 'virtual:articles',
  basePath = '/',
  linksOnly = false,
  reader,
  feed,
  share = false,
  lockedDirectory,
  lockedLevels,
  // Anyone can read CI's build log.
  publicLog = !!process.env.CI,
} = {}) {
  const resolvedId = `\0${moduleId}`;
  let root;
  let documentsRoot;
  let base;
  let assetsDir;
  let articleRoot;
  let lockedRoot;
  let levelsFile;
  let publicDir;
  let copyDirectory;
  let mermaidDirectory;
  let logger;
  let shareCards;
  let catalog;
  let feeds;
  let bySlug;
  let assetsByMarker;
  let changedFiles;
  const watched = new Set();
  const compiled = new Map();
  const shownCopies = new Map();
  // Astro emits article images in the SSR pass and feeds in the client pass.
  const emittedAssets = new Map();
  // Public images that articles show belong to the catalog too: a replaced one gets its new size.
  const ownsFile = (file) => {
    const resolved = path.resolve(file);
    return (
      [articleRoot, lockedRoot].some(
        (owner) => owner && resolved.startsWith(`${owner}${path.sep}`),
      ) ||
      resolved === levelsFile ||
      watched.has(resolved)
    );
  };
  // Locked files are named from the public folder too, as the catalog's change keys are.
  const invalidate = (file) => {
    if (file) changedFiles?.add(path.relative(articleRoot, file).replaceAll('\\', '/'));
    else changedFiles = undefined;
    catalog = undefined;
    feeds = undefined;
    bySlug = undefined;
    assetsByMarker = undefined;
  };

  const readCatalog = () => {
    if (!catalog) {
      // Vite calls watchChange before the server's own watcher, so the old files stay
      // owned until the new catalog lists its own.
      watched.clear();
      const levels = levelsFile ? readLevels(levelsFile, named(levelsFile)) : [];
      if (levels.length) watched.add(levelsFile);
      catalog = buildArticleCatalog(articleRoot, (file) => watched.add(file), {
        collection,
        basePath,
        cache: compiled,
        changedFiles,
        publicDir,
        copyDirectory,
        lockedRoot,
        levels,
        publicLog,
      });
      catalog.levels = levels;
      // Static share pages are built by site-share; listing entries carry the same
      // card so a client-rendered route can update its own preview. A locked document has
      // no card of its own, which would show its summary: it shares the site's.
      if (share) {
        shareCards ??= {
          publicRoot: publicDir,
          sky: skyDigest(publicDir),
          site: collectionById.get(collection)?.site,
        };
        for (const article of catalog.articles)
          article.share = article.locked
            ? { path: sharePath(basePath, article.slug), image: siteCard(shareCards).url }
            : summaryShare(article, { collection, basePath }, shareCards);
      }
      changedFiles = new Set();
      bySlug = new Map(catalog.articles.map((article) => [article.slug, article]));
      assetsByMarker = new Map([...catalog.assets].map(([file, marker]) => [marker, file]));
    }
    return catalog;
  };
  // Feeds carry each post in full, with photos at full size. `assetUrl` names the file behind
  // an attachment marker: in builds the emitted file, in development the dev server's path.
  const fullFeeds = (assetUrl) => {
    const { articles, assets, copies } = readCatalog();
    const resized = new Set([...copies.values()].map((copy) => assets.get(copy.file)));
    const open = articles.filter((article) => !article.locked);
    return renderFeeds(open, { ...feed, basePath }, (article, url) =>
      feedHtml(article.html, { url, assetUrl, copies: resized }),
    );
  };
  // Files are named in messages as the repository names them.
  const named = (file) => path.relative(documentsRoot, file).replaceAll('\\', '/');
  // Vite names an emitted file from its own root.
  const sourcePath = (marker) =>
    path.relative(root, assetsByMarker.get(marker)).replaceAll('\\', '/');
  // The dev server serves a file in its root at the file's own path, and any other under /@fs/.
  const servedPath = (marker) => {
    const name = sourcePath(marker);
    return name.startsWith('../') || path.isAbsolute(name)
      ? `/@fs/${assetsByMarker.get(marker).replaceAll('\\', '/').replace(/^\//, '')}`
      : `/${name}`;
  };
  const readFeeds = () => (feeds ??= fullFeeds(servedPath));
  // Each copy is made once, when an article first shows it. Where a copy cannot be made
  // or saves too little, the article shows the photo itself. `files` names the file behind
  // each attachment marker of the catalog the article comes from.
  const shownHtml = async (article, { copies, filesByMarker }, warn) => {
    const files = new Map();
    const hidden = new Set();
    const markers = new Set(article.html.match(/__ALICIA_ARTICLE_ASSET_\d+__/g));
    await Promise.all(
      [...markers].map(async (marker) => {
        const file = filesByMarker.get(marker);
        files.set(marker, file);
        const copy = copies.get(file);
        if (!copy) return;
        if (!shownCopies.has(file))
          shownCopies.set(
            file,
            writePhotoCopy(copy).catch((error) => {
              warn(`Showing ${named(copy.source)} at full size: ${error.message}`);
              return false;
            }),
          );
        if (!(await shownCopies.get(file))) hidden.add(marker);
      }),
    );
    let html = withoutCopies(article.html, hidden);
    if (html.includes('class="article-mermaid"'))
      html = await renderStaticMermaid(html, {
        lang: article.lang,
        cacheDir: mermaidDirectory,
        warn,
      });
    return { html, files };
  };
  const shownArticle = async (article, warn) => {
    const { copies } = readCatalog();
    const shown = await shownHtml(article, { copies, filesByMarker: assetsByMarker }, warn);
    return articleModule({ ...article, html: shown.html }, shown.files);
  };

  // A file's name in the private bundle comes from its contents, read once until it changes.
  const privateNames = new Map();
  const privateFileName = (file) => {
    const stat = fs.statSync(file);
    const version = `${stat.ino}:${stat.size}:${stat.mtimeMs}`;
    let named = privateNames.get(file);
    if (named?.version !== version) {
      named = { version, name: privateName(fs.readFileSync(file), path.extname(file)) };
      privateNames.set(file, named);
    }
    return named.name;
  };
  /**
   * The catalog's documents for the private bundle (private.mjs): each one's name, title, date
   * and level, and for a locked one its reading payload, whose photos, their copies and
   * attachments are at `filesBase` under names made from their contents. `files` holds the file
   * behind each such name.
   */
  const privateCatalog = async (current, filesBase, warn) => {
    const files = new Map();
    const documents = [];
    const filesByMarker = new Map([...current.assets].map(([file, marker]) => [marker, file]));
    // A public log never names a locked document's photos.
    const photoWarn = publicLog
      ? () => warn('Showing a photo of a locked document at full size')
      : warn;
    for (const article of current.articles) {
      const { slug, title, date, locked, level } = article;
      const entry = {
        path: pageName(collection, slug),
        title,
        date,
        level: locked ? level : null,
      };
      if (locked) {
        const shown = await shownHtml(
          article,
          { copies: current.copies, filesByMarker },
          photoWarn,
        );
        const names = {};
        const html = shown.html.replace(/__ALICIA_ARTICLE_ASSET_\d+__/g, (marker) => {
          const file = shown.files.get(marker);
          if (!file) return marker;
          const name = privateFileName(file);
          files.set(name, file);
          names[filesBase + name] = path.basename(file);
          return filesBase + name;
        });
        entry.payload = lockedPayload(article, html, names);
        entry.files = Object.keys(names).map((url) => url.slice(filesBase.length));
      }
      documents.push(entry);
    }
    return { levels: current.levels, documents, files };
  };
  // Read once per catalog, and again whenever an edit makes a new one.
  let privateRead;
  const readPrivate = (filesBase, warn = (message) => logger.warn(message)) => {
    const current = readCatalog();
    if (privateRead?.catalog !== current || privateRead.filesBase !== filesBase)
      privateRead = {
        catalog: current,
        filesBase,
        result: privateCatalog(current, filesBase, warn),
      };
    return privateRead.result;
  };
  // Constant-time lookups for per-request consumers such as static share pages.
  const readArticle = (slug) => {
    readCatalog();
    return bySlug.get(slug);
  };

  return {
    name: `local-${directory}`,
    api: { collection, basePath, moduleId, reader, readCatalog, readArticle, readPrivate },
    configResolved(config) {
      root = config.root;
      documentsRoot = path.resolve(config.root, sourceRoot ?? '.');
      base = config.base;
      assetsDir = config.build.assetsDir;
      articleRoot = path.resolve(documentsRoot, directory);
      lockedRoot = lockedDirectory && path.resolve(documentsRoot, lockedDirectory);
      levelsFile = lockedLevels && path.resolve(documentsRoot, lockedLevels);
      publicDir = config.publicDir;
      copyDirectory = path.join(config.cacheDir, 'article-images');
      mermaidDirectory = path.join(config.cacheDir, 'mermaid-svgs');
      logger = config.logger;
    },
    buildStart() {
      invalidate();
    },
    watchChange(file) {
      if (ownsFile(file)) invalidate(file);
    },
    resolveId(id) {
      return id === moduleId || id.startsWith(`${moduleId}/`) ? `\0${id}` : null;
    },
    async load(id) {
      if (id !== resolvedId && !id.startsWith(`${resolvedId}/`)) return null;
      readCatalog();
      if (id === resolvedId) {
        for (const file of watched) this.addWatchFile(file);
        return listingModule(catalog, moduleId);
      }
      if (id === `${resolvedId}/unlisted` && this.environment.name !== 'client') {
        const slugs = catalog.articles
          .filter((article) => article.unlisted)
          .map(({ slug }) => slug);
        return `export default ${JSON.stringify(slugs)};`;
      }
      if (id === `${resolvedId}/search`) return searchModule(catalog);
      if (id === `${resolvedId}/latest`) return latestModule(catalog);
      if (id === `${resolvedId}/recent`) return recentModule(catalog);
      if (id === `${resolvedId}/titles`) return titlesModule(catalog);
      const prefix = `${resolvedId}/entry/`;
      if (!id.startsWith(prefix)) return null;
      const article = bySlug.get(decodeURIComponent(id.slice(prefix.length)));
      if (!article) throw new Error(`Unknown article module: ${id.slice(1)}`);
      // A locked document's text never becomes a module, which the site would publish.
      if (article.locked) throw new Error(`Locked articles have no module: ${id.slice(1)}`);
      return shownArticle(article, (message) => this.warn(message));
    },
    transformIndexHtml() {
      if (!feed) return;
      return feedFormats.map(({ path, type, label }) => ({
        tag: 'link',
        attrs: {
          rel: 'alternate',
          type,
          title: `${feed.title} · ${label}`,
          href: linksOnly ? new URL(path, feed.siteUrl).href : path,
        },
        injectTo: 'head',
      }));
    },
    async generateBundle(_options, bundle) {
      if (!feed || linksOnly) return;
      for (const output of Object.values(bundle))
        if (output.type === 'asset' && output.fileName.startsWith(`${assetsDir}/`))
          for (const name of output.originalFileNames ?? [])
            emittedAssets.set(name, output.fileName);
      if (this.environment && this.environment.name !== 'client') return;
      const assetUrl = (marker) => {
        const name = sourcePath(marker);
        if (!emittedAssets.has(name)) {
          // Vite writes small files into the page itself, so feeds get a file of their own.
          const file = assetsByMarker.get(marker);
          const source = fs.readFileSync(file);
          const hash = crypto.createHash('sha256').update(source).digest('hex').slice(0, 8);
          const { name: stem, ext } = path.parse(file);
          const fileName = path.posix.join(assetsDir, `${stem}-${hash}${ext}`);
          if (!bundle[fileName]) this.emitFile({ type: 'asset', fileName, source });
          emittedAssets.set(name, fileName);
        }
        return base + emittedAssets.get(name);
      };
      for (const [pathname, source] of Object.entries(fullFeeds(assetUrl)))
        this.emitFile({ type: 'asset', fileName: pathname.slice(1), source });
      for (const file of watched) this.addWatchFile(file);
    },
    async closeBundle() {
      await closeMermaidRenderer();
    },
    configureServer(server) {
      if (feed && !linksOnly)
        server.middlewares.use((req, res, next) => {
          const pathname = new URL(req.url, 'http://localhost').pathname;
          const format = feedFormats.find((format) => format.path === pathname);
          if (!format) return next();
          serveGenerated(req, res, next, format.type, () => readFeeds()[pathname]);
        });
      server.watcher.add(articleRoot);
      if (lockedRoot) server.watcher.add(lockedRoot);
      if (levelsFile) server.watcher.add(levelsFile);
      const reload = (file) => {
        if (!ownsFile(file)) return;
        invalidate(file);
        for (const [id, module] of server.moduleGraph.idToModuleMap) {
          if (id === resolvedId || id.startsWith(`${resolvedId}/`))
            server.moduleGraph.invalidateModule(module);
        }
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', reload).on('change', reload).on('unlink', reload);
      server.httpServer?.once('close', () => {
        server.watcher.off('add', reload).off('change', reload).off('unlink', reload);
        void closeMermaidRenderer();
      });
    },
  };
}
