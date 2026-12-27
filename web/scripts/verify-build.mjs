import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { decodeHTML } from 'entities';
import { blogFeed, feedFormats } from '../src/config/feeds.mjs';
import { decodeSlug, pageName } from '../src/config/sharing.mjs';
import { published } from '../src/config/sites.mjs';
import { readContract } from './api/contract.mjs';
import { buildArticleCatalog } from './content/catalog.mjs';
import { contentRoot, webRoot } from './content/paths.mjs';
import { plainText } from './content/text.mjs';
import { privateName, readPrivate } from './content/private.mjs';
import { siteCard, skyCard } from './share/spec.mjs';
import { jpegSize } from './share/jpeg.mjs';

const report = process.argv.includes('--report');
const out = path.resolve(process.argv.slice(2).find((arg) => arg !== '--report') || 'dist');
const fontsOrigin = new URL(process.env.VITE_HOME_URL || published.home).origin;
const sizes = {};
const giscusThemes = ['day', 'night', 'shared'].map((theme) => `giscus/${theme}.css`);
const deferred =
  /virtual:|PostReader|AlbumPostReader|LockedNote|LockedPost|MemoryAlbum|scatter\.|ArticleComments|ListenButton|ListenPlayer|ShareButton|TextButton|SearchResults|LockedArticle|PetalField|sky\/(?:wind|canopy|falling|sights|festive|fireworks|lanterns)\.|giscus|renderMermaid|katex|content\/figures\/|guestbookNotes|postcardHost|PostcardSheet|Postcard\.|lines\/library/i;
// Pages share most chunks: read and compress each file once for the whole report.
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
 * `feeds` says where the feeds named in its pages are.
 */
function verifySite({ name, root, pages, files = [], feeds }) {
  const siteUrl = published[name];
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
  const entries = new Map(
    pages.map((page) => [page, fs.readFileSync(path.join(root, page), 'utf8')]),
  );
  const byFile = new Map(Object.entries(manifest).map(([key, chunk]) => ['/' + chunk.file, key]));
  const islandPages = new Set(['observatory/index.html', 'sky/index.html']);
  for (const [page, html] of entries) {
    const visited = new Set();
    const files = new Set();
    const hasIsland = name === 'home' && islandPages.has(page);
    function visit(key) {
      if (visited.has(key)) return;
      visited.add(key);
      assert.ok(!deferred.test(key), `${page} eagerly imports ${key}`);
      const chunk = manifest[key];
      assert.ok(chunk, `Missing build chunk: ${key}`);
      if (!hasIsland) {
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
    if (!hasIsland)
      assert.doesNotMatch(html, /<astro-island\b|<article class="article-body"/, page);
    for (const [, url] of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+\.js)"/g)) {
      assert.ok(byFile.has(url), `${page} has an unknown script: ${url}`);
      visit(byFile.get(url));
    }
    assert.ok(visited.size, `${page} has no scripts`);
    for (const [, url] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
      const css = fs.readFileSync(path.join(root, url), 'utf8');
      assert.doesNotMatch(css, /\.reading-layout\{|\.katex\{|@font-face\{font-family:KaTeX/, page);
      files.add(url.slice(1));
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
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.doesNotMatch(sitemap, /404\.html|[?&](?:q|sort)=/);
  // Every site has the worker and its offline page. The homepage also has a manifest.
  for (const file of ['sw.js', 'offline.html', ...files])
    assert.ok(fs.existsSync(path.join(root, file)), 'Missing file: ' + file);
  const homeHeadings = {
    'index.html': /<h1 id="hero-title">/,
    'about/index.html': /<h1>About<span>\.<\/span><\/h1>/,
    'guestbook/index.html': /<h1>Guestbook<span>\.<\/span><\/h1>/,
    'observatory/index.html': /<h1>The Observatory<\/h1>/,
    'sky/index.html': /<h1>Look up<span>\.<\/span><\/h1>/,
    '404.html': /<span class="not-found-code">404<\/span>/,
  };
  for (const [page, html] of entries) {
    if (files.includes('manifest.webmanifest'))
      assert.ok(
        html.includes('<link rel="manifest" href="/manifest.webmanifest"'),
        `${page} has no manifest`,
      );
    if (name === 'home') {
      assert.ok(html.includes('<div class="opening"'), `${page} has no opening`);
      // A visitor sees the opening while the styles are on their way: none may hold it up.
      assert.doesNotMatch(
        html.slice(0, html.indexOf('<div class="opening"')),
        /<link rel="stylesheet"(?![^>]*media="print")/,
        page,
      );
      assert.match(html, homeHeadings[page], page);
    } else {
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
    }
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
  const checkPage = (file, html) => {
    const rel = path.relative(root, file);
    const redirect = name === 'home' && rel.startsWith('notes' + path.sep);
    if (!redirect && !rel.startsWith('admin/')) {
      const head = html.split('</head>', 1)[0];
      // Do not put a locked address or its HTML in an assertion message.
      const links = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
      if (rel !== '404.html') {
        const og = [...head.matchAll(/<meta property="og:url" content="([^"]+)"/g)];
        assert.ok(
          links.length === 1 && og.length === 1 && og[0][1] === links[0][1],
          'Each page must have one canonical address and a matching og:url',
        );
      }
      if (feeds !== undefined)
        for (const { path: pathname, type, label } of feedFormats)
          assert.ok(
            head.includes(
              `<link rel="alternate" type="${type}" title="${blogFeed.title} · ${label}" href="${feeds}${pathname}"`,
            ),
            `${name} has a page without ${type} discovery`,
          );
    }
    if (!redirect) {
      assert.doesNotMatch(html, /__ALICIA_ARTICLE_ASSET_/);
      if (name === 'home') assert.ok(html.includes('data-opening'), `${rel} has no opening`);
      else assert.doesNotMatch(html, /data-opening|class="opening"/);
      assert.match(
        html,
        /<link rel="stylesheet" href="\/assets\/slices[^"]+\.css" media="print" onload="[^"]+media='all'"/,
      );
      assert.match(html, /<link rel="stylesheet" href="\/assets\/[^"]+\.css">/);
      assert.doesNotMatch(html, /<script[^>]* src="(?!\/assets\/)/);
    }
    for (const [, url] of html.matchAll(/\s(?:src|href|component-url|renderer-url)="([^"]+)"/g)) {
      if (/^https?:/.test(url)) continue;
      if (url.startsWith('#')) {
        if (rel === '404.html') assert.ok(html.includes(`id="${url.slice(1)}"`));
        continue;
      }
      if (/^(?:mailto|tel|data):/.test(url)) continue;
      assert.ok(
        rel !== '404.html' || /^\/(?!\/)/.test(url),
        `404 URL is not root-relative: ${url}`,
      );
      const { pathname } = new URL(decodeHTML(url), new URL(rel, siteUrl));
      const target = path.join(root, decodeURIComponent(pathname));
      assert.ok(fs.existsSync(target), `${rel} names ${url}, which is missing`);
    }
  };
  const lockedFiles = new Set();
  for (const file of pageFiles) {
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('<meta name="locked-article"')) lockedFiles.add(file);
    try {
      checkPage(file, html);
    } catch (error) {
      // Assertion errors can include the entire input, even with a custom message.
      if (lockedFiles.has(file)) throw new Error('A locked page failed verification');
      throw error;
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
      const label = lockedFiles.has(file)
        ? 'A locked page'
        : `${name}/${path.relative(root, file)}`;
      const text = fs.readFileSync(file, 'utf8');
      assert.ok(
        !/(?:href="|url\(['"]?)(?:\.\.)?\/fonts\//.test(text),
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
  const siteImage = siteCard({ publicRoot: path.join(webRoot, 'public'), site: name }).url;
  const siteName = { home: 'Alicia', blog: 'Alicia’s Blog', wiki: 'Alicia’s Wiki' }[name];
  // Every public document has its own title card.
  const assertCard = (url, label) => {
    assert.ok(url, label + ' has no share card');
    const pathname = new URL(decodeHTML(url)).pathname;
    assert.ok(pathname.startsWith('/images/share/'), label + ' uses an unexpected image: ' + url);
    const file = path.join(root, decodeURIComponent(pathname).slice(1));
    assert.ok(fs.existsSync(file), 'Missing share card: ' + url);
    // A file that is not a JPEG has no size and fails here as well.
    assert.deepEqual(jpegSize(fs.readFileSync(file)), { width: 1200, height: 630 }, url);
  };
  // Astro renders document bodies at build time. None may turn up in a browser script.
  const documentScripts = new Map(
    Object.entries(manifest)
      .filter(([key]) => /^(?:\.\.\/)?virtual:[^/]+\/entry\//.test(key))
      .map(([key, chunk]) => ['/' + chunk.file, key.replace('../', '')]),
  );
  const bodies = new Map();
  assert.equal(documentScripts.size, 0, `${name} ships document bodies in scripts`);
  if (name !== 'home') {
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
  assert.ok(name !== 'home' || !sharePages.length, `${name} has documents: ${sharePages}`);
  for (const pathname of sharePages) {
    const file = path.join(root, decodeURIComponent(pathname).slice(1), 'index.html');
    assert.ok(fs.existsSync(file), 'Missing static share page: ' + pathname);
    const html = fs.readFileSync(file, 'utf8');
    const canonical = new URL(pathname, siteUrl).href;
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
    const body = html.match(/<article class="article-body"[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert.ok(body, pathname + ' has no static text');
    const text = plainText(body.replace(/<svg\b[\s\S]*?<\/svg>/g, ''));
    assert.equal(text, bodies.get(slugOf(pathname)), pathname + ' differs from its source');
    assert.ok(
      entries.get('index.html').includes(`href="${pathname}"`),
      'Missing document link: ' + pathname,
    );
    bodies.delete(slugOf(pathname));
    assert.ok(html.includes(`property="og:image" content="${ld.image}"`), pathname);
    assert.ok(html.includes(`name="twitter:image" content="${ld.image}"`), pathname);
    assertCard(ld.image, pathname);
  }
  assert.equal(bodies.size, 0, `Missing public documents in ${name}`);
  for (const page of pages.filter((page) => page !== '404.html')) {
    const html = entries.get(page);
    const canonical = new URL(page.replace(/index\.html$/, ''), siteUrl).href;
    assert.ok(html.includes(`rel="canonical" href="${canonical}"`), page);
    assert.ok(html.includes(`property="og:site_name" content="${siteName}"`), page);
    const picture = new URL(page === 'sky/index.html' ? skyCard.url : siteImage, siteUrl).href;
    assert.ok(html.includes(`property="og:image" content="${picture}"`), page);
    assert.ok(html.includes(`name="twitter:image" content="${picture}"`), page);
    assertCard(picture, page);
  }
  // Locked documents: a page with the site's card that says only that it is locked, out of
  // search results, and fetches no document script. Build logs are public and an unlisted one's
  // address is not, so a failure never says which page it is.
  const locked = [];
  for (const file of lockedFiles) {
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(!html.includes('<article class="article-body"'), 'A locked document has public text');
    const island = name === 'wiki' ? 'LockedNote' : 'LockedPost';
    assert.ok(html.includes(`component-url="/assets/${island}.`), 'A locked document cannot open');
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
    assert.ok(card === new URL(siteImage, siteUrl).href, 'Wrong site card on a locked page');
    assertCard(card, 'A locked document');
  }
  for (const [key] of Object.entries(manifest)) {
    if (!/virtual:.*\/entry\//.test(key)) continue;
    assert.fail(`${name} has a document script: ${key}`);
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
  files: [...giscusThemes, ...feedFormats.map((format) => format.path)],
  feeds: '',
});
const notes = verifySite({
  name: 'wiki',
  root: path.join(out, 'wiki'),
  pages: ['index.html', '404.html'],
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
