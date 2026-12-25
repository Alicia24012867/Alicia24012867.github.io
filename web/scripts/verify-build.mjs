import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { decodeHTML } from 'entities';
import { feedFormats } from '../src/config/feeds.mjs';
import { lockedFilePrefix, lockedRingDirectory } from '../src/config/locked.mjs';
import { decodeSlug, pageName } from '../src/config/sharing.mjs';
import { published } from '../src/config/sites.mjs';
import { readContract } from './api/contract.mjs';
import { privateName, readPrivate } from './content/private.mjs';
import { jpegSize } from './share/jpeg.mjs';

const report = process.argv.includes('--report');
const out = path.resolve(process.argv.slice(2).find((arg) => arg !== '--report') || 'dist');
const sizes = {};
const giscusThemes = ['day', 'night', 'shared'].map((theme) => `giscus/${theme}.css`);
const deferred =
  /virtual:|ArticleReader|WikiNote|ArticleBody|ArticleComments|ListenButton|ListenPlayer|ShareButton|TextButton|SearchResults|MusicPlayer|LockedArticle|PetalField|sky\/(?:wind|canopy|falling|sights|festive|fireworks|lanterns)\.|giscus|renderMermaid|katex|content\/figures\//i;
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

/**
 * Checks one of the sites; returns the slugs of its public documents. `moduleId` is that of its
 * documents, if it has any; `feeds` says where the feeds named in its pages are.
 */
function verifySite({ name, root, pages, moduleId, files = [], feeds }) {
  const siteUrl = published[name];
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
  for (const page of pages) {
    const visited = new Set();
    const files = new Set();
    function visit(key) {
      if (visited.has(key)) return;
      visited.add(key);
      assert.ok(!deferred.test(key), `${page} eagerly imports ${key}`);
      const chunk = manifest[key];
      assert.ok(chunk, `Missing build chunk: ${key}`);
      files.add(chunk.file);
      for (const css of chunk.css ?? []) {
        files.add(css);
        assert.ok(!/(katex|reader)/i.test(css), `${page} eagerly loads reader or formula styles`);
      }
      for (const dependency of chunk.imports ?? []) visit(dependency);
    }
    // The missing page of a side site is its first one under another name (side-site.mjs).
    visit(manifest[page] ? page : 'index.html');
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
  const entries = new Map(
    pages.map((page) => [page, fs.readFileSync(path.join(root, page), 'utf8')]),
  );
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
  for (const file of pageFiles)
    for (const [, url] of fs.readFileSync(file, 'utf8').matchAll(/(?:src|href)="([^"]+)"/g)) {
      const name = path.relative(root, file);
      if (/^https?:/.test(url)) continue;
      assert.ok(
        name !== '404.html' || /^\/(?!\/)/.test(url),
        `404 URL is not root-relative: ${url}`,
      );
      const { pathname } = new URL(decodeHTML(url), new URL(name, siteUrl));
      const target = path.join(root, decodeURIComponent(pathname));
      assert.ok(fs.existsSync(target), `${name} names ${url}, which is missing`);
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
    assert.match(html, /<script type="module"/, pathname + ' does not boot the site');
    const slug = decodeSlug(pathname.slice(1, -1));
    const own = `${moduleId}/entry/${encodeURIComponent(slug)}`;
    const early = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)]
      .map((match) => documentScripts.get(decodeHTML(match[1])))
      .filter(Boolean);
    assert.deepEqual(early, [own], pathname + ' must fetch its own document early, and no other');
    assertCard(html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1], pathname);
  }
  for (const page of pages.filter((page) => page !== '404.html')) {
    const html = entries.get(page);
    assert.match(
      html,
      /<link rel="canonical" href="[^"]+"\s*\/?>/,
      page + ' has no canonical link',
    );
    assertCard(html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1], page);
  }
  // Locked documents: a page with the site's card that names only its sealed file, which is
  // sealed, and fetches no document script of its own.
  const sealedName = new RegExp(`^${lockedFilePrefix}[0-9a-f]{16}\\.[a-z0-9]+$`);
  const sealedFiles = fs
    .readdirSync(path.join(root, 'assets'))
    .filter((name) => sealedName.test(name));
  // Key rings sit in a folder of their own, named by the key that opens each.
  const ringFolder = path.join(root, lockedRingDirectory);
  const rings = fs.existsSync(ringFolder) ? fs.readdirSync(ringFolder) : [];
  for (const name of rings)
    assert.match(
      name,
      /^[0-9a-f]{16}\.bin$/,
      'Not a key ring: ' + lockedRingDirectory + '/' + name,
    );
  assert.ok(!rings.length || sealedFiles.length, 'Key rings without sealed files');
  for (const file of [
    ...sealedFiles.map((name) => path.join('assets', name)),
    ...rings.map((name) => path.join(lockedRingDirectory, name)),
  ]) {
    const head = fs.readFileSync(path.join(root, file)).subarray(0, 6);
    assert.ok(head[0] === 1 && head.readUInt32BE(1) >= 600_000, 'Not a sealed file: ' + file);
  }
  let lockedPages = 0;
  for (const file of pageFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const sealed = html.match(/<meta name="locked-article" content="([^"]+)"\s*\/?>/)?.[1];
    if (!sealed) continue;
    lockedPages++;
    const label = path.relative(root, file);
    assert.ok(
      sealedFiles.includes(path.basename(decodeHTML(sealed))),
      label + ' names no sealed file',
    );
    assert.match(html, /<meta name="robots" content="noindex"\s*\/?>/, label);
    assert.doesNotMatch(
      html,
      /article:tag|<meta name="author"/,
      label + ' describes a locked document',
    );
    assert.ok(html.includes(`rel="preload" as="fetch" crossorigin href="${sealed}"`), label);
    const early = [
      ...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g),
    ].filter((match) => documentScripts.has(decodeHTML(match[1])));
    assert.deepEqual(early, [], label + ' fetches a document script');
    const card = html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1];
    assertCard(card, label);
    assert.match(new URL(decodeHTML(card)).pathname, /^\/images\/share\/(?:blog|wiki)\./, label);
  }
  assert.ok(!sealedFiles.length || lockedPages, 'Sealed files without locked pages');
  for (const [key, chunk] of Object.entries(manifest)) {
    if (!/virtual:.*\/entry\//.test(key)) continue;
    assert.ok(moduleId && key.includes(moduleId), `${name} ships ${key}`);
    assert.ok(chunk.isDynamicEntry, `${key} is not lazy`);
    for (const dependency of chunk.imports ?? [])
      assert.ok(!/virtual:.*\/entry\//.test(dependency), `${key} loads another document`);
  }
  return sharePages.map((pathname) => decodeSlug(pathname.slice(1, -1)));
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
}
// The notes were pages of the homepage's site: each old address still leads to the new one.
for (const slug of ['', ...notes]) {
  const file = path.join(out, 'notes', slug, 'index.html');
  assert.ok(fs.existsSync(file), 'No way on from the old address of ' + slug);
  assert.match(fs.readFileSync(file, 'utf8'), /location\.replace\("https?:/, slug);
}
// The blog API's bundle sits beside the site, never in it: every page, and locked documents in
// plain form with their files, named by their contents. Failures name only those names, since
// build logs are public.
const privateBundle = readPrivate(path.join(path.dirname(out), 'dist-private'));
const { levels, pages: privatePages, files: privateFiles } = privateBundle.manifest;
assert.deepEqual(
  readContract().validate('PrivateManifest', privateBundle.manifest),
  [],
  'The private manifest breaks docs/api/openapi.yaml',
);
const openPages = privatePages.filter((page) => page.level === null).map((page) => page.path);
assert.deepEqual(
  new Set(openPages),
  new Set(posts.map((slug) => pageName('blog', slug))),
  'The private manifest and the sitemap name different public pages',
);
for (const page of privatePages) {
  assert.equal(!!page.document, page.level !== null, 'Only locked pages have a private document');
  if (!page.document) continue;
  const payload = JSON.parse(privateBundle.documents.get(page.document));
  assert.ok(payload.slug && payload.title && typeof payload.html === 'string', page.document);
  assert.doesNotMatch(payload.html, /__ALICIA_ARTICLE_ASSET_/, page.document + ' keeps a marker');
  for (const [, name] of payload.html.matchAll(/\/api\/private\/files\/([^"\s,]+)/g))
    assert.ok(privateFiles[name], page.document + ' shows a file the manifest lacks: ' + name);
  for (const url of Object.keys(payload.files))
    assert.ok(privateFiles[url.split('/').pop()], page.document + ' names a missing file');
}
for (const [name, file] of privateBundle.files) {
  assert.ok(levels.includes(privateFiles[name].level), 'A private file has no level: ' + name);
  assert.equal(privateName(fs.readFileSync(file), path.extname(name)), name, 'Renamed: ' + name);
}
if (report) console.log(JSON.stringify(sizes, null, 2));
else
  console.log(
    'Build verified: listings exclude article bodies, readers, diagrams, figures, and formula styles.',
  );
