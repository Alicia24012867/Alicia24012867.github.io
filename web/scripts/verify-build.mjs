import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { decodeHTML } from 'entities';
import { blogFeed, feedFormats } from '../src/config/feeds.mjs';
import { lockedFilePrefix, lockedRingDirectory } from '../src/config/locked.mjs';
import { decodeSlug } from '../src/config/sharing.mjs';
import { readContract } from './api/contract.mjs';
import { privateName, readPrivate } from './content/private.mjs';
import { jpegSize } from './share/jpeg.mjs';

const report = process.argv.includes('--report');
const root = path.resolve(process.argv.slice(2).find((arg) => arg !== '--report') || 'dist');
const pages = [
  'index.html',
  'blog/index.html',
  'notes/index.html',
  'about/index.html',
  'desk/index.html',
  'guestbook/index.html',
  'observatory/index.html',
  'sky/index.html',
  '404.html',
];
const sizes = {};
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
const deferred =
  /virtual:|ArticleReader|NoteReader|ArticleBody|ArticleComments|ListenButton|ListenPlayer|ShareButton|TextButton|SearchResults|MusicPlayer|LockedArticle|PetalField|sky\/(?:wind|canopy|falling|sights|pour|festive|fireworks|lanterns)\.|giscus|renderMermaid|katex|content\/figures\//i;
// Entry pages share most chunks: read and compress each file once for the whole report.
const fileSizes = new Map();
function fileSize(file) {
  let size = fileSizes.get(file);
  if (!size) {
    const data = fs.readFileSync(path.join(root, file));
    size = { bytes: data.length, gzip: gzipSync(data).length };
    fileSizes.set(file, size);
  }
  return size;
}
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
  visit(page);
  if (report) {
    const total = { js: 0, jsGzip: 0, css: 0, cssGzip: 0 };
    for (const file of files) {
      const { bytes, gzip } = fileSize(file);
      const type = file.endsWith('.css') ? 'css' : 'js';
      total[type] += bytes;
      total[`${type}Gzip`] += gzip;
    }
    sizes[page] = total;
  }
}
const entries = new Map(
  pages.map((page) => [page, fs.readFileSync(path.join(root, page), 'utf8')]),
);
for (const { path: pathname, type } of feedFormats) {
  const xml = fs.readFileSync(path.join(root, pathname), 'utf8');
  assert.ok(xml.startsWith('<?xml version="1.0"'), `Missing XML declaration: ${pathname}`);
  for (const [page, html] of entries) {
    assert.ok(html.includes(`type="${type}"`), `${page} does not discover ${type}`);
    assert.ok(html.includes(`href="${pathname}"`), `${page} does not link to ${pathname}`);
  }
}
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
assert.doesNotMatch(sitemap, /404\.html|[?&](?:q|sort)=/);
// Reading offline: the worker, its note and the home screen manifest ship with every build.
for (const file of [
  'sw.js',
  'offline.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
])
  assert.ok(fs.existsSync(path.join(root, file)), 'Missing offline file: ' + file);
for (const [page, html] of entries) {
  assert.ok(
    html.includes('<link rel="manifest" href="/manifest.webmanifest"'),
    `${page} has no manifest`,
  );
  // A visitor sees the opening while the styles are on their way: none may hold it up.
  assert.ok(html.includes('<div class="opening"'), `${page} has no opening`);
  assert.doesNotMatch(html, /<link rel="stylesheet"(?![^>]*media="print")/, page);
}
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
assert.ok(robots.includes(`Sitemap: ${new URL('/sitemap.xml', blogFeed.siteUrl).href}`));
const notFound = entries.get('404.html');
for (const theme of ['day', 'night', 'shared'])
  assert.ok(
    fs.existsSync(path.join(root, 'giscus', theme + '.css')),
    'Missing comment theme: ' + theme,
  );
assert.match(notFound, /<meta name="robots" content="noindex"/);
for (const match of notFound.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const url = match[1];
  if (url.startsWith('https://')) continue;
  assert.ok(url.startsWith('/') && !url.startsWith('//'), `404 URL is not root-relative: ${url}`);
  assert.ok(fs.existsSync(path.join(root, url)), `404 target is missing: ${url}`);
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
    .filter(([key]) => /^virtual:[^/]+\/entry\//.test(key))
    .map(([key, chunk]) => ['/' + chunk.file, key]),
);
const sharePages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((match) => new URL(decodeHTML(match[1])))
  .filter((url) => url.origin === new URL(blogFeed.siteUrl).origin)
  .map((url) => url.pathname)
  .filter((pathname) => /^\/(?:blog|notes)\/.+\/$/.test(pathname));
for (const pathname of sharePages) {
  const file = path.join(root, decodeURIComponent(pathname).slice(1), 'index.html');
  assert.ok(fs.existsSync(file), 'Missing static share page: ' + pathname);
  const html = fs.readFileSync(file, 'utf8');
  const canonical = new URL(pathname, blogFeed.siteUrl).href;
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
  const [, collection, encoded] = pathname.match(/^\/(blog|notes)\/(.+)\/$/);
  const own = `virtual:${collection === 'blog' ? 'articles' : 'notes'}/entry/${encodeURIComponent(decodeSlug(encoded))}`;
  const early = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)]
    .map((match) => documentScripts.get(decodeHTML(match[1])))
    .filter(Boolean);
  assert.deepEqual(early, [own], pathname + ' must fetch its own document early, and no other');
  assertCard(html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1], pathname);
}
for (const page of pages.filter((page) => page !== '404.html')) {
  const html = entries.get(page);
  assert.match(html, /<link rel="canonical" href="[^"]+"\s*\/?>/, page + ' has no canonical link');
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
  assert.match(name, /^[0-9a-f]{16}\.bin$/, 'Not a key ring: ' + lockedRingDirectory + '/' + name);
assert.ok(!rings.length || sealedFiles.length, 'Key rings without sealed files');
for (const file of [
  ...sealedFiles.map((name) => path.join('assets', name)),
  ...rings.map((name) => path.join(lockedRingDirectory, name)),
]) {
  const head = fs.readFileSync(path.join(root, file)).subarray(0, 6);
  assert.ok(head[0] === 1 && head.readUInt32BE(1) >= 600_000, 'Not a sealed file: ' + file);
}
const pagesIn = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return pagesIn(file);
    return entry.name === 'index.html' ? [file] : [];
  });
let lockedPages = 0;
for (const file of ['blog', 'notes'].flatMap((collection) =>
  pagesIn(path.join(root, collection)),
)) {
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
  const early = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)].filter(
    (match) => documentScripts.has(decodeHTML(match[1])),
  );
  assert.deepEqual(early, [], label + ' fetches a document script');
  const card = html.match(/<meta property="og:image" content="([^"]+)"\s*\/?>/)?.[1];
  assertCard(card, label);
  assert.match(new URL(decodeHTML(card)).pathname, /^\/images\/share\/site\./, label);
}
assert.ok(!sealedFiles.length || lockedPages, 'Sealed files without locked pages');
// The blog API's bundle sits beside the site, never in it: every page, and locked documents in
// plain form with their files, named by their contents. Failures name only those names, since
// build logs are public.
const privateBundle = readPrivate(path.join(path.dirname(root), 'dist-private'));
const { levels, pages: privatePages, files: privateFiles } = privateBundle.manifest;
assert.deepEqual(
  readContract().validate('PrivateManifest', privateBundle.manifest),
  [],
  'The private manifest breaks docs/api/openapi.yaml',
);
const openPages = privatePages.filter((page) => page.level === null).map((page) => page.path);
assert.deepEqual(
  new Set(openPages),
  new Set(sharePages),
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
for (const [key, chunk] of Object.entries(manifest)) {
  if (!/virtual:.*\/entry\//.test(key)) continue;
  assert.ok(chunk.isDynamicEntry, `${key} is not lazy`);
  for (const dependency of chunk.imports ?? [])
    assert.ok(!/virtual:.*\/entry\//.test(dependency), `${key} loads another document`);
}
if (report) console.log(JSON.stringify(sizes, null, 2));
else
  console.log(
    'Build verified: listings exclude article bodies, readers, diagrams, figures, and formula styles.',
  );
