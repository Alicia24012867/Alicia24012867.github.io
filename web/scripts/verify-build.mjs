import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { decodeHTML } from 'entities';
import { feedFormats } from '../src/config/feeds.mjs';
import { decodeSlug, pageName } from '../src/config/sharing.mjs';
import { published } from '../src/config/sites.mjs';
import { readContract } from './api/contract.mjs';
import { buildArticleCatalog } from './content/catalog.mjs';
import { contentRoot } from './content/paths.mjs';
import { plainText } from './content/text.mjs';
import { privateName, readPrivate } from './content/private.mjs';
import { jpegSize } from './share/jpeg.mjs';

const report = process.argv.includes('--report');
const out = path.resolve(process.argv.slice(2).find((arg) => arg !== '--report') || 'dist');
const fontsOrigin = new URL(process.env.VITE_HOME_URL || published.home).origin;
const sizes = {};
const giscusThemes = ['day', 'night', 'shared'].map((theme) => `giscus/${theme}.css`);
const deferred =
  /virtual:|ArticleReader|PostReader|AlbumPostReader|LockedNote|LockedPost|MemoryAlbum|scatter\.|ArticleBody|ArticleComments|ListenButton|ListenPlayer|ShareButton|TextButton|SearchResults|LockedArticle|PetalField|sky\/(?:wind|canopy|falling|sights|festive|fireworks|lanterns)\.|giscus|renderMermaid|katex|content\/figures\//i;
// Entry pages share most chunks: read and compress each file once for the whole report.
const fileSizes = new Map();
function fileSize(file) {
  let size = fileSizes.get(file);
  if (!size) {
    const data = fs.readFileSync(file);
    size = { bytes: data.length, gzip: gzipSync(data).length };
    fileSizes.set(file, size);
  }
  return size;
}

/** The slug of a document from its address on its own site: /moments/. */
const slugOf = (pathname) => decodeSlug(pathname.slice(1, -1));

/**
 * Checks one of the sites; returns the slugs of its public documents and of its locked ones.
 * `moduleId` is that of its documents, if it has any; `feeds` says where the feeds named in its
 * pages are.
 */
function verifySite({ name, root, pages, moduleId, files = [], feeds }) {
  const siteUrl = published[name];
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
  const entries = new Map(
    pages.map((page) => [page, fs.readFileSync(path.join(root, page), 'utf8')]),
  );
  const astro = name !== 'home';
  const byFile = new Map(Object.entries(manifest).map(([key, chunk]) => ['/' + chunk.file, key]));
  for (const [page, html] of entries) {
    const visited = new Set();
    const files = new Set();
    function visit(key) {
      if (visited.has(key)) return;
      visited.add(key);
      assert.ok(!deferred.test(key), `${page} eagerly imports ${key}`);
      const chunk = manifest[key];
      assert.ok(chunk, `Missing build chunk: ${key}`);
      if (astro) {
        assert.doesNotMatch(key, /react|reader|search\.tsx|list\.tsx/i, page);
        const code = fs.readFileSync(path.join(root, chunk.file), 'utf8');
        assert.doesNotMatch(
          code,
          /react\.transitional\.element|react\.production|react-dom\//,
          page,
        );
      }
      files.add(chunk.file);
      for (const css of chunk.css ?? []) {
        files.add(css);
        assert.ok(!/(katex|reader)/i.test(css), `${page} eagerly loads reader or formula styles`);
      }
      for (const dependency of chunk.imports ?? []) visit(dependency);
    }
    if (astro) {
      assert.doesNotMatch(html, /<astro-island\b|<article class="article-body"/, page);
      for (const [, url] of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+\.js)"/g)) {
        assert.ok(byFile.has(url), `${page} has an unknown script: ${url}`);
        visit(byFile.get(url));
      }
      assert.ok(visited.size, `${page} has no scripts`);
      for (const [, url] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
        const css = fs.readFileSync(path.join(root, url), 'utf8');
        assert.doesNotMatch(
          css,
          /\.reading-layout\{|\.katex\{|@font-face\{font-family:KaTeX/,
          page,
        );
        files.add(url.slice(1));
      }
    } else {
      // The blog uses its listing entry for missing pages too.
      visit(manifest[page] ? page : 'index.html');
    }
    if (report) {
      const total = { js: 0, jsGzip: 0, css: 0, cssGzip: 0 };
      for (const file of files) {
        const { bytes, gzip } = fileSize(path.join(root, file));
        const type = file.endsWith('.css') ? 'css' : 'js';
        total[type] += bytes;
        total[`${type}Gzip`] += gzip;
      }
      sizes[name + '/' + page] = total;
    }
  }
  if (feeds)
    for (const { path: pathname, type } of feedFormats)
      for (const [page, html] of entries) {
        assert.ok(html.includes(`type="${type}"`), `${page} does not discover ${type}`);
        assert.ok(
          html.includes(`href="${feeds}${pathname}"`),
          `${page} does not link to ${pathname}`,
        );
      }
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.doesNotMatch(sitemap, /404\.html|[?&](?:q|sort)=/);
  // Reading offline: the worker, its note and the home screen manifest ship with every build.
  for (const file of ['sw.js', 'offline.html', ...files])
    assert.ok(fs.existsSync(path.join(root, file)), 'Missing file: ' + file);
  for (const [page, html] of entries) {
    if (files.includes('manifest.webmanifest'))
      assert.ok(
        html.includes('<link rel="manifest" href="/manifest.webmanifest"'),
        `${page} has no manifest`,
      );
    if (astro) {
      assert.match(
        html,
        page === '404.html'
          ? name === 'wiki'
            ? /<h1>No such note yet\.<\/h1>/
            : /<h1>No such post yet\.<\/h1>/
          : name === 'wiki'
            ? /<h1>Notebook/
            : /<h1>Writing/,
      );
      continue;
    }
    // A visitor sees the opening while the styles are on their way: none may hold it up.
    assert.ok(html.includes('<div class="opening"'), `${page} has no opening`);
    assert.doesNotMatch(html, /<link rel="stylesheet"(?![^>]*media="print")/, page);
  }
  const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
  assert.ok(robots.includes(`Sitemap: ${new URL('/sitemap.xml', siteUrl).href}`));
  const notFound = entries.get('404.html');
  assert.match(notFound, /<meta name="robots" content="noindex"/);
  assert.doesNotMatch(notFound, /<link rel="canonical"/);
  // What a page names of its own site is there. The missing page is shown at any depth, so it
  // names things from the root. The side sites, in folders of the homepage's, have their own root.
  const htmlIn = (directory) =>
    fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) return sides.includes(path.relative(out, file)) ? [] : htmlIn(file);
      return /^(?:index|404)\.html$/.test(entry.name) ? [file] : [];
    });
  const pageFiles = htmlIn(root);
  for (const file of pageFiles) {
    const html = fs.readFileSync(file, 'utf8');
    if (astro) {
      assert.doesNotMatch(html, /data-opening|class="opening"|__ALICIA_ARTICLE_ASSET_/);
      assert.match(
        html,
        /<link rel="stylesheet" href="\/assets\/slices[^"]+\.css" media="print" onload="[^"]+media='all'"/,
      );
      assert.match(html, /<link rel="stylesheet" href="\/assets\/[^"]+\.css">/);
      assert.doesNotMatch(html, /<script[^>]* src="(?!\/assets\/)/);
    }
    for (const [, url] of html.matchAll(/\s(?:src|href|component-url|renderer-url)="([^"]+)"/g)) {
      const name = path.relative(root, file);
      if (/^https?:/.test(url)) continue;
      if (astro && url.startsWith('#')) {
        if (name === '404.html') assert.ok(html.includes(`id="${url.slice(1)}"`));
        continue;
      }
      if (astro && /^(?:mailto|tel|data):/.test(url)) continue;
      assert.ok(
        name !== '404.html' || /^\/(?!\/)/.test(url),
        `404 URL is not root-relative: ${url}`,
      );
      const { pathname } = new URL(decodeHTML(url), new URL(name, siteUrl));
      const target = path.join(root, decodeURIComponent(pathname));
      assert.ok(fs.existsSync(target), `${name} names ${url}, which is missing`);
    }
  }
  // Side sites reuse the homepage's fonts rather than shipping duplicate copies.
  if (name !== 'home') {
    assert.ok(
      !fs.existsSync(path.join(root, 'fonts')),
      `${name} ships its own fonts/ instead of reusing the homepage's`,
    );
    const assetCss = fs
      .readdirSync(path.join(root, 'assets'))
      .filter((file) => file.endsWith('.css'))
      .map((file) => path.join(root, 'assets', file));
    const fontUsers = [
      ...pageFiles,
      path.join(root, 'offline.html'),
      ...assetCss,
      ...(files.includes('giscus/shared.css') ? [path.join(root, 'giscus/shared.css')] : []),
    ];
    let sharedFontRefs = 0;
    for (const file of fontUsers) {
      const label = `${name}/${path.relative(root, file)}`;
      const text = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(
        text,
        /(?:href="|url\(['"]?)(?:\.\.)?\/fonts\//,
        `${label} still references a local /fonts/ path`,
      );
      for (const [, pathname] of text.matchAll(
        new RegExp(
          `${fontsOrigin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\/fonts\\/[^"')\\s]+)`,
          'g',
        ),
      )) {
        sharedFontRefs++;
        assert.ok(
          fs.existsSync(path.join(out, decodeURIComponent(pathname).slice(1))),
          `${label} names shared font ${pathname}, which is missing from dist/fonts/`,
        );
      }
    }
    assert.ok(sharedFontRefs > 100, `${name} did not reference the shared fonts`);
  }
  // Every published document ships a static share page with its own title card.
  const assertCard = (url, label) => {
    assert.ok(url, label + ' has no share card');
    const pathname = new URL(decodeHTML(url)).pathname;
    assert.ok(pathname.startsWith('/images/share/'), label + ' uses an unexpected image: ' + url);
    const file = path.join(root, decodeURIComponent(pathname).slice(1));
    assert.ok(fs.existsSync(file), 'Missing share card: ' + url);
    // A file that is not a JPEG has no size and fails here as well.
    assert.deepEqual(jpegSize(fs.readFileSync(file)), { width: 1200, height: 630 }, url);
  };
  // Each document's own script, by its path; a static page fetches its own early, and no other.
  const documentScripts = new Map(
    Object.entries(manifest)
      .filter(([key]) => /^(?:\.\.\/)?virtual:[^/]+\/entry\//.test(key))
      .map(([key, chunk]) => ['/' + chunk.file, key.replace('../', '')]),
  );
  const bodies = new Map();
  if (astro) {
    assert.equal(documentScripts.size, 0, `${name} ships document bodies in scripts`);
    const collection = name === 'wiki' ? 'notes' : 'blog';
    const { articles } = buildArticleCatalog(path.join(contentRoot, collection), undefined, {
      collection,
    });
    for (const article of articles) bodies.set(article.slug, plainText(article.html));
  }
  const sharePages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(decodeHTML(match[1])))
    .filter((url) => url.origin === new URL(siteUrl).origin)
    .map((url) => url.pathname)
    .filter((pathname) => !pages.includes(pathname.slice(1) + 'index.html'));
  assert.ok(moduleId || !sharePages.length, `${name} has documents: ${sharePages}`);
  for (const pathname of sharePages) {
    const file = path.join(root, decodeURIComponent(pathname).slice(1), 'index.html');
    assert.ok(fs.existsSync(file), 'Missing static share page: ' + pathname);
    const html = fs.readFileSync(file, 'utf8');
    const canonical = new URL(pathname, siteUrl).href;
    assert.match(
      html,
      /<link rel="canonical" href="[^"]+"\s*\/?>/,
      pathname + ' has no canonical link',
    );
    assert.equal(
      decodeHTML(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || ''),
      canonical,
      pathname + ' canonical link is not absolute and stable',
    );
    assert.match(html, /<meta property="og:type" content="article"\s*\/?>/, pathname);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"\s*\/?>/, pathname);
    assert.match(html, /<meta property="article:published_time" content="[^"]+"\s*\/?>/, pathname);
    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, pathname + ' has no JSON-LD structured data');
    const ld = JSON.parse(ldMatch[1]);
    assert.equal(ld['@type'], name === 'wiki' ? 'TechArticle' : 'BlogPosting', pathname);
    assert.equal(ld.url, canonical, pathname);
    assert.match(html, /<script type="module"/, pathname + ' does not boot the site');
    const own = `${moduleId}/entry/${encodeURIComponent(slugOf(pathname))}`;
    const early = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)]
      .map((match) => documentScripts.get(decodeHTML(match[1])))
      .filter(Boolean);
    if (astro) {
      const body = html.match(/<article class="article-body"[^>]*>([\s\S]*?)<\/article>/)?.[1];
      assert.ok(body, pathname + ' has no static text');
      const text = plainText(body.replace(/<svg\b[\s\S]*?<\/svg>/g, ''));
      assert.equal(text, bodies.get(slugOf(pathname)), pathname + ' differs from its source');
      assert.ok(
        entries.get('index.html').includes(`href="${pathname}"`),
        'Missing document link: ' + pathname,
      );
      bodies.delete(slugOf(pathname));
    } else {
      assert.deepEqual(early, [own], pathname + ' must fetch its own document early, and no other');
    }
    assertCard(html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1], pathname);
  }
  assert.equal(bodies.size, 0, `Missing public documents in ${name}`);
  for (const page of pages.filter((page) => page !== '404.html')) {
    const html = entries.get(page);
    assert.match(
      html,
      /<link rel="canonical" href="[^"]+"\s*\/?>/,
      page + ' has no canonical link',
    );
    assertCard(html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1], page);
  }
  // Locked documents: a page with the site's card that says only that it is locked, out of
  // search results, and fetches no document script. Build logs are public and an unlisted one's
  // address is not, so a failure never says which page it is.
  const locked = [];
  for (const file of pageFiles) {
    const html = fs.readFileSync(file, 'utf8');
    if (!html.includes('<meta name="locked-article"')) continue;
    if (astro) {
      assert.ok(
        !html.includes('<article class="article-body"'),
        'A locked document has public text',
      );
      const island = name === 'wiki' ? 'LockedNote' : 'LockedPost';
      assert.ok(
        html.includes(`component-url="/assets/${island}.`),
        'A locked document cannot open',
      );
    }
    locked.push(slugOf(new URL(html.match(/rel="canonical" href="([^"]+)"/)[1]).pathname));
    assert.ok(
      /<meta name="robots" content="noindex"\s*\/?>/.test(html),
      'Search engines may list a locked document',
    );
    assert.ok(
      !/article:tag|<meta name="author"|application\/ld\+json/.test(html),
      'The page of a locked document describes it',
    );
    assert.ok(
      ![...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)].some((match) =>
        documentScripts.has(decodeHTML(match[1])),
      ),
      'The page of a locked document fetches the script of another',
    );
    const card = html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1];
    assert.ok(
      /\/images\/share\/(?:blog|wiki)\.[^/]+$/.test(card),
      'A locked document has a card of its own',
    );
    assertCard(card, 'A locked document');
  }
  for (const [key, chunk] of Object.entries(manifest)) {
    if (!/virtual:.*\/entry\//.test(key)) continue;
    assert.ok(!astro, `${name} has a document script`);
    assert.ok(moduleId && key.includes(moduleId), `${name} ships ${key}`);
    assert.ok(chunk.isDynamicEntry, `${key} is not lazy`);
    for (const dependency of chunk.imports ?? [])
      assert.ok(!/virtual:.*\/entry\//.test(dependency), `${key} loads another document`);
  }
  // Mermaid diagrams render to static SVGs at build time; no diagram or KaTeX JS ships to clients.
  const assets = fs.readdirSync(path.join(root, 'assets'));
  for (const file of assets) {
    assert.doesNotMatch(
      file,
      /^(?:renderMermaid|mermaid|cytoscape|katex|.*Diagram).*\.js$/i,
      `${name} ships client diagram/formula JS: ${file}`,
    );
  }
  if (name !== 'home') {
    for (const key of Object.keys(manifest)) {
      assert.doesNotMatch(
        key,
        /virtual:notes\/search/,
        `${name} bundles monolithic virtual:notes/search instead of using Pagefind`,
      );
    }
  }
  if (name === 'wiki') {
    for (const file of ['pagefind/pagefind.js', 'pagefind/pagefind-entry.json'])
      assert.ok(fs.existsSync(path.join(root, file)), `wiki is missing ${file}`);
  }
  return { open: sharePages.map(slugOf), locked };
}

// The sites in folders of the homepage's, each with an address of its own.
const sides = ['blog', 'wiki'];
verifySite({
  name: 'home',
  root: out,
  pages: [
    'index.html',
    'about/index.html',
    'guestbook/index.html',
    'observatory/index.html',
    'sky/index.html',
    '404.html',
  ],
  files: [
    'manifest.webmanifest',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
    ...giscusThemes,
  ],
  // The feeds are the blog's, and the homepage only says where.
  feeds: published.blog.replace(/\/$/, ''),
});
const posts = verifySite({
  name: 'blog',
  root: path.join(out, 'blog'),
  pages: ['index.html', '404.html'],
  moduleId: 'virtual:articles',
  files: [...giscusThemes, ...feedFormats.map((format) => format.path)],
  feeds: '',
});
const notes = verifySite({
  name: 'wiki',
  root: path.join(out, 'wiki'),
  pages: ['index.html', '404.html'],
  moduleId: 'virtual:notes',
});
for (const { path: pathname } of feedFormats) {
  const xml = fs.readFileSync(path.join(out, 'blog', pathname), 'utf8');
  assert.ok(xml.startsWith('<?xml version="1.0"'), `Missing XML declaration: ${pathname}`);
  assert.ok(xml.includes(new URL(pathname, published.blog).href), `${pathname} names another site`);
  for (const other of ['', 'wiki'])
    assert.ok(!fs.existsSync(path.join(out, other, pathname)), `Only the blog has ${pathname}`);
}
// The notes were pages of the homepage's site: each old address still leads to the new one.
for (const slug of ['', ...notes.open]) {
  const file = path.join(out, 'notes', slug, 'index.html');
  assert.ok(fs.existsSync(file), 'No way on from the old address of ' + slug);
  assert.match(fs.readFileSync(file, 'utf8'), /location\.replace\("https?:/, slug);
}
/**
 * What a site keeps from the public sits beside it, never in it: the names of all its pages, and
 * the text of its locked documents with their files, named by their contents. Failures name
 * only those names, since build logs are public.
 */
function verifyPrivate(directory, collection, { open, locked }) {
  const bundle = readPrivate(directory);
  const { levels, pages, files } = bundle.manifest;
  assert.deepEqual(
    readContract().validate('PrivateManifest', bundle.manifest),
    [],
    'The private manifest breaks docs/api/openapi.yaml',
  );
  const listed = (isLocked) =>
    new Set(pages.filter((page) => (page.level !== null) === isLocked).map((page) => page.path));
  const shipped = (slugs) => new Set(slugs.map((slug) => pageName(collection, slug)));
  assert.deepEqual(
    listed(false),
    shipped(open),
    'The private manifest and the sitemap name different public pages',
  );
  assert.ok(
    isDeepStrictEqual(listed(true), shipped(locked)),
    'The private manifest and the site have different locked pages',
  );
  for (const page of pages) {
    assert.equal(!!page.document, page.level !== null, 'Only locked pages have a private document');
    if (!page.document) continue;
    const payload = JSON.parse(bundle.documents.get(page.document));
    assert.ok(payload.slug && payload.title && typeof payload.html === 'string', page.document);
    assert.ok(!payload.html.includes('__ALICIA_ARTICLE_ASSET_'), page.document + ' keeps a marker');
    for (const [, name] of payload.html.matchAll(/\/api\/private\/files\/([^"\s,]+)/g))
      assert.ok(files[name], page.document + ' shows a file the manifest lacks: ' + name);
    for (const url of Object.keys(payload.files))
      assert.ok(files[url.split('/').pop()], page.document + ' names a missing file');
  }
  for (const [name, file] of bundle.files) {
    assert.ok(levels.includes(files[name].level), 'A private file has no level: ' + name);
    assert.equal(privateName(fs.readFileSync(file), path.extname(name)), name, 'Renamed: ' + name);
  }
  return bundle;
}
const privateRoot = path.join(path.dirname(out), 'dist-private');
const bundles = [
  verifyPrivate(privateRoot, 'blog', posts),
  verifyPrivate(path.join(privateRoot, 'wiki'), 'notes', notes),
];

// Nothing public may hold the text of a locked document, known by its longest stretches, or the
// name of a photo or attachment of one.
const kept = bundles.flatMap(({ manifest, documents }) => [
  ...Object.keys(manifest.files).map((name) => [name]),
  ...[...documents.values()].map((source) =>
    JSON.parse(source)
      .html.split(/<[^>]*>|[&;"'`\\\n]/)
      .map((stretch) => stretch.trim())
      .filter((stretch) => stretch.length >= 12)
      .sort((a, b) => b.length - a.length)
      .slice(0, 3),
  ),
]);
for (const entry of fs.readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!/\.(?:css|html|js|json|svg|txt|webmanifest|xml)$/.test(entry.name)) continue;
  const file = path.join(entry.parentPath, entry.name);
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(
    !kept.some((parts) => parts.length && parts.every((part) => text.includes(part))),
    'A public file holds a part of a locked document' +
      (process.env.CI ? '' : ': ' + path.relative(out, file)),
  );
}

if (report) console.log(JSON.stringify(sizes, null, 2));
else
  console.log(
    'Build verified: listings exclude article bodies, readers, diagrams, figures, and formula styles.',
  );
