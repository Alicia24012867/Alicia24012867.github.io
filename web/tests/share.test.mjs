import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build, createServer, preview } from 'vite';
import { buildArticleCatalog } from '../scripts/content/catalog.mjs';
import { articlesPlugin } from '../scripts/content/plugin.mjs';
import {
  createSharePage,
  pagePreloads,
  sharePageHtml,
  sharePlugin,
} from '../scripts/content/share.mjs';
import { notFoundPlugin } from '../scripts/not-found.mjs';
import { jpegSize } from '../scripts/share/jpeg.mjs';
import {
  articleCard,
  cardCollections,
  cardSites,
  requireCard,
  requireSiteCard,
  siteCard,
  skyCard,
} from '../scripts/share/spec.mjs';
import { repoRoot, webRoot } from '../scripts/content/paths.mjs';

const siteUrl = 'https://example.com/';

const head = [
  '<meta name="description" content="Listing" />',
  '<meta property="og:title" content="Alicia’s Blog" />',
  '<meta property="og:description" content="Listing" />',
  '<meta property="og:type" content="website" />',
  '<link rel="canonical" href="https://example.com/blog/" />',
  '<meta property="og:url" content="https://example.com/blog/" />',
  '<meta property="og:image" content="https://example.com/images/share/site.aaa.jpg" />',
  '<meta property="og:image:alt" content="Alicia" />',
  '<meta name="twitter:title" content="Alicia’s Blog" />',
  '<meta name="twitter:description" content="Listing" />',
  '<meta name="twitter:image" content="https://example.com/images/share/site.aaa.jpg" />',
  '<meta name="twitter:image:alt" content="Alicia" />',
].join('\n    ');
const shell =
  '<!doctype html>\n<html lang="en">\n  <head>\n    ' +
  head +
  '\n    <title>Alicia’s Blog</title>\n  </head>\n  <body>\n    <div id="root"></div>\n' +
  '    <noscript>Please enable JavaScript to read the blog.</noscript>\n' +
  '    <script type="module" src="/assets/blog.js"></script>\n  </body>\n</html>\n';

const article = {
  slug: 'nested/中文 note',
  title: 'A < B & "C"',
  description: 'Summary & more',
  author: 'Alicia',
  tags: ['life', '中文'],
  date: '2026-01-02',
  updated: '2026-02-03T12:00:00+08:00',
  section: 'life',
};
const card = { url: '/images/share/blog/nested/中文 note.abc123.jpg' };

test('a static share page rewrites the entry head for one article', () => {
  const html = sharePageHtml(shell, article, { siteUrl, card });
  const canonical = new URL('/nested/%E4%B8%AD%E6%96%87%20note/', siteUrl).href;
  const image = new URL(card.url, siteUrl).href;
  assert.match(html, /<title>A &lt; B &amp; &quot;C&quot; · Alicia’s Blog<\/title>/);
  assert.ok(html.includes('<link rel="canonical" href="' + canonical + '" />'));
  assert.equal(html, sharePageHtml(shell, article, { siteUrl, card }));
  for (const tag of [
    'property="og:title" content="A &lt; B &amp; &quot;C&quot; · Alicia’s Blog"',
    'property="og:type" content="article"',
    'property="og:url" content="' + canonical + '"',
    'property="og:image" content="' + image + '"',
    'name="twitter:image" content="' + image + '"',
    'property="article:published_time" content="2026-01-02T00:00:00.000Z"',
    'property="article:modified_time" content="2026-02-03T04:00:00.000Z"',
    'property="article:section" content="Life"',
    'name="author" content="Alicia"',
    'property="article:tag" content="中文"',
  ])
    assert.ok(html.includes(tag), 'missing ' + tag);
  assert.match(html, /<noscript>A &lt; B &amp; &quot;C&quot; · Alicia’s Blog/);
  assert.doesNotMatch(html, /Please enable JavaScript/);
  assert.match(html, /<script type="module" src="\/assets\/blog.js"><\/script>/);
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, 'missing JSON-LD structured data');
  const ld = JSON.parse(ldMatch[1]);
  assert.equal(ld['@type'], 'BlogPosting');
  assert.equal(ld.headline, article.title);
  assert.equal(ld.url, canonical);
  assert.equal(ld.image, image);
  assert.equal(ld.author.name, 'Alicia');
  assert.deepEqual(ld.keywords, ['life', '中文']);
  const noteHtml = sharePageHtml(
    shell,
    { ...article, title: 'Note </script><script>', lang: 'zh', wordCount: 420 },
    { siteUrl, collection: 'notes', card },
  );
  assert.doesNotMatch(noteHtml, /<\/script><script>/);
  const noteLd = JSON.parse(
    noteHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
  assert.equal(noteLd['@type'], 'TechArticle');
  assert.equal(noteLd.headline, 'Note </script><script>');
  assert.equal(noteLd.inLanguage, 'zh');
  assert.equal(noteLd.wordCount, 420);
  const lockedHtml = sharePageHtml(shell, { ...article, locked: true }, { siteUrl, card });
  assert.doesNotMatch(lockedHtml, /application\/ld\+json/);
  assert.throws(
    () =>
      sharePageHtml('<html><head></head><body></body></html>', article, {
        siteUrl,
        card,
      }),
    /分享页模板缺少/,
  );
  assert.throws(
    () => sharePageHtml(shell, article, { siteUrl, collection: 'missing', card }),
    /未知的文章集合/,
  );
});

test('head replacements keep dollar sequences literal and accept unchanged values', () => {
  const changed = { ...article, title: "$& $` $' $$", description: "$& and $'" };
  const html = sharePageHtml(shell, changed, { siteUrl, card });
  assert.ok(
    html.includes('<title>' + changed.title.replaceAll('&', '&amp;') + ' · Alicia’s Blog</title>'),
  );
  assert.equal((html.match(/<script type="module"/g) ?? []).length, 1);
  const sameTitleShell = shell.replace(
    '<title>Alicia’s Blog</title>',
    '<title>A &lt; B &amp; &quot;C&quot; · Alicia’s Blog</title>',
  );
  assert.doesNotThrow(() => sharePageHtml(sameTitleShell, article, { siteUrl, card }));
});

test('one compiled entry shell renders each document independently', () => {
  const options = { siteUrl };
  const render = createSharePage(shell, options);
  const other = { ...article, slug: 'other', title: 'Other title', tags: [] };
  const first = render(article, card);
  const second = render(other, card);
  assert.equal(first, sharePageHtml(shell, article, { ...options, card }));
  assert.equal(second, sharePageHtml(shell, other, { ...options, card }));
  assert.ok(second.includes('<title>Other title · Alicia’s Blog</title>'));
  assert.doesNotMatch(second, /A &lt; B|中文/);
  // Only the first copy of a repeated tag belongs to the document; later copies stay.
  const repeated = shell.replace(
    '</head>',
    '<meta property="og:title" content="Kept" />\n  </head>',
  );
  assert.match(sharePageHtml(repeated, article, { ...options, card }), /content="Kept"/);
  const formatted = shell.replace(
    '<noscript>Please enable JavaScript to read the blog.</noscript>',
    '<noscript\n      >Please enable JavaScript to read the blog.</noscript\n    >',
  );
  assert.doesNotMatch(sharePageHtml(formatted, article, { ...options, card }), /Please enable/);
  assert.throws(() => createSharePage(shell.replace('<title>', '\0<title>'), options), /NUL/);
});

test('a document page fetches its reader, its own body and formula styles early', () => {
  const chunk = (fileName, facadeModuleId, imports = [], css = []) => ({
    type: 'chunk',
    fileName,
    facadeModuleId,
    imports,
    viteMetadata: { importedCss: new Set(css) },
  });
  const outputs = [
    chunk('assets/blog.js', '/site/blog/index.html', ['assets/shared.js'], ['assets/blog.css']),
    chunk('assets/shared.js', null),
    chunk('assets/Reader.js', '/site/blog/ArticleReader.tsx', [
      'assets/shared.js',
      'assets/blog.js',
      'assets/comments.js',
    ]),
    chunk('assets/comments.js', null, ['assets/shared.js'], ['assets/comments.css']),
    chunk('assets/post.js', '\0virtual:articles/entry/post'),
    chunk('assets/other.js', '\0virtual:articles/entry/other'),
    chunk('assets/中文.js', '\0virtual:articles/entry/' + encodeURIComponent('nested/中文 note')),
    {
      type: 'asset',
      fileName: 'assets/katex.css',
      originalFileNames: ['node_modules/katex/dist/katex.min.css'],
    },
  ];
  const preloads = pagePreloads(
    Object.fromEntries(outputs.map((output) => [output.fileName, output])),
    { root: '/site', base: '/' },
  );
  // The entry shell already loads its own script, shared chunks and styles.
  const entry =
    '<script type="module" crossorigin src="/assets/blog.js"></script>' +
    '<link rel="modulepreload" crossorigin href="/assets/shared.js">' +
    '<link rel="stylesheet" crossorigin href="/assets/blog.css">';
  const blog = { moduleId: 'virtual:articles', reader: 'blog/ArticleReader.tsx' };
  const links = (html) =>
    [...html.matchAll(/\n {4}<link ([^>]*) crossorigin href="([^"]+)">/g)].map(
      ([, attributes, href]) => attributes + ' ' + href,
    );
  assert.deepEqual(links(preloads(entry, blog, { slug: 'post' })), [
    'rel="modulepreload" /assets/Reader.js',
    'rel="modulepreload" /assets/comments.js',
    'rel="modulepreload" /assets/post.js',
    'rel="preload" as="style" /assets/comments.css',
  ]);
  assert.deepEqual(links(preloads(entry, blog, { slug: 'nested/中文 note', hasMath: true })), [
    'rel="modulepreload" /assets/Reader.js',
    'rel="modulepreload" /assets/comments.js',
    'rel="modulepreload" /assets/中文.js',
    'rel="preload" as="style" /assets/comments.css',
    'rel="preload" as="style" /assets/katex.css',
  ]);
  // Without a reader to name, a page still fetches its own body early.
  assert.deepEqual(links(preloads(entry, { moduleId: 'virtual:articles' }, { slug: 'other' })), [
    'rel="modulepreload" /assets/other.js',
  ]);
  assert.equal(preloads(entry, blog, { slug: 'missing' }).includes('missing'), false);
  // The links go at the end of the page head.
  const page = shell.replace('<title>', entry + '<title>');
  const render = createSharePage(page, {
    siteUrl,
    preload: (document) => preloads(page, blog, document),
  });
  assert.match(
    render({ ...article, slug: 'post' }, card),
    /<link rel="preload" as="style" crossorigin href="\/assets\/comments.css">\n {2}<\/head>/,
  );
});

test('share cards stay valid when Git dates change during a commit', () => {
  const options = { publicRoot: '/unused', sky: 'fixture' };
  const before = articleCard(article, 'blog', options);
  const after = articleCard(
    { ...article, date: '2027-01-01', updated: '2027-02-01' },
    'blog',
    options,
  );
  assert.equal(before.digest, after.digest);
  assert.notEqual(
    before.digest,
    articleCard({ ...article, title: 'Revised title' }, 'blog', options).digest,
  );
  // A card names the site that has the document.
  assert.equal(before.spec.footer, 'blog.nymphilia.com');
  assert.equal(articleCard(article, 'notes', options).spec.footer, 'wiki.nymphilia.com');
});

for (const mode of ['development', 'preview']) {
  test(mode + ' serves one static page per published document', async (t) => {
    const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-share-')));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    for (const directory of ['blog', 'content/blog', 'content/notes', 'public/images'])
      mkdirSync(path.join(root, directory), { recursive: true });
    writeFileSync(path.join(root, 'main.js'), 'document.documentElement.dataset.entry = "ready";');
    const entry = (title) =>
      shell.replaceAll('Alicia’s Blog', title).replace('/assets/blog.js', '/main.js');
    writeFileSync(path.join(root, 'index.html'), entry('Home'));
    writeFileSync(path.join(root, 'blog/index.html'), entry('Blog'));
    writeFileSync(
      path.join(root, '404.html'),
      '<html><head><title>Page not found</title></head><body><h1>404</h1></body></html>',
    );
    writeFileSync(
      path.join(root, 'content/blog/post.md'),
      '---\ntitle: Static share post\ndescription: Summary text\nsection: life\ntags: [life]\n---\n\nBody text.',
    );
    writeFileSync(path.join(root, 'content/notes/note.md'), '# Note title\n\nNote body.');
    writeFileSync(path.join(root, 'content/blog/draft.md'), '---\ndraft: true\n---\n# Draft');
    for (const slug of ['nested/中文 note', '100% ready', 'literal%20name', 'hash#query?']) {
      const file = path.join(root, 'content/blog', slug + '.md');
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, '---\ndate: 2026-01-01\n---\n# Encoded title\n\nSummary.');
    }

    writeFileSync(path.join(root, 'public/images/summer-sky.webp'), 'fake sky bytes');

    const publicRoot = path.join(root, 'public');
    const cards = new Map();
    for (const { id, directory } of cardCollections) {
      const catalog = buildArticleCatalog(path.join(root, directory), () => {}, { collection: id });
      for (const item of catalog.articles) {
        const info = articleCard(item, id, { publicRoot });
        cards.set(`${id}/${item.slug}`, info);
        mkdirSync(path.dirname(info.file), { recursive: true });
        writeFileSync(info.file, 'fake card');
      }
    }
    const home = siteCard({ publicRoot });
    mkdirSync(path.dirname(home.file), { recursive: true });
    writeFileSync(home.file, 'fake card');

    const blog = articlesPlugin({ basePath: '/blog/' });
    const notes = articlesPlugin({
      collection: 'notes',
      directory: 'content/notes',
      moduleId: 'virtual:notes',
    });
    const options = {
      root,
      configFile: false,
      appType: 'mpa',
      base: '/',
      logLevel: 'silent',
      plugins: [notFoundPlugin(), blog, notes, sharePlugin([blog.api, notes.api], { siteUrl })],
    };
    let server;
    if (mode === 'development') {
      server = await createServer({
        ...options,
        server: { host: '127.0.0.1', port: 0, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      await server.listen();
      t.after(() => server.close());
    } else {
      await build({
        ...options,
        build: {
          rolldownOptions: {
            input: ['index.html', 'blog/index.html', '404.html'].map((file) =>
              path.join(root, file),
            ),
          },
        },
      });
      assert.ok(existsSync(path.join(root, 'dist/blog/post/index.html')));
      server = await preview({ ...options, preview: { host: '127.0.0.1', port: 0 } });
      t.after(() => new Promise((resolve) => server.httpServer.close(resolve)));
    }
    const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
    const listing = await (await fetch(origin + '/blog/')).text();
    assert.match(listing, /<title>Blog<\/title>/);
    assert.match(listing, /name="twitter:title" content="Blog"/);

    const page = await fetch(origin + '/blog/post/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    const html = await page.text();
    assert.match(html, /<title>Static share post · Alicia’s Blog<\/title>/);
    assert.match(html, /content="Summary text"/);
    assert.match(html, /property="og:type" content="article"/);
    assert.match(html, /property="article:section" content="Life"/);
    assert.ok(html.includes('href="https://example.com/blog/post/"'));
    const info = cards.get('blog/post');
    assert.ok(html.includes('content="https://example.com' + info.url + '"'));
    assert.match(html, /<script type="module"/);
    const indexPage = await fetch(origin + '/blog/post/index.html');
    assert.equal(indexPage.status, 200);
    assert.match(await indexPage.text(), /<title>Static share post · Alicia’s Blog<\/title>/);

    for (const slug of ['nested/中文 note', '100% ready', 'literal%20name', 'hash#query?']) {
      const url = '/blog/' + slug.split('/').map(encodeURIComponent).join('/') + '/';
      const response = await fetch(origin + url);
      assert.equal(response.status, 200, url);
      const pageHtml = await response.text();
      assert.match(pageHtml, /<title>Encoded title · Alicia’s Blog<\/title>/);
      const imageUrl = pageHtml.match(/property="og:image" content="([^"]+)"/)?.[1];
      const parsed = new URL(imageUrl);
      assert.equal(parsed.search, '', 'card file names must not become query parameters');
      assert.equal(parsed.hash, '', 'card file names must not become fragments');
      assert.equal((await fetch(origin + parsed.pathname)).status, 200, imageUrl);
    }

    const note = await (await fetch(origin + '/note/')).text();
    assert.match(note, /<title>Note title · Alicia’s Wiki<\/title>/);
    assert.match(note, /href="https:\/\/example.com\/note\/"/);

    const headResponse = await fetch(origin + '/blog/post/', { method: 'HEAD' });
    assert.equal(headResponse.status, 200);
    assert.equal(await headResponse.text(), '');
    for (const missing of ['/blog/missing/', '/blog/draft/', '/deep/missing/']) {
      const response = await fetch(origin + missing);
      assert.equal(response.status, 404, missing + ' should not render a share page');
    }
    const image = await fetch(origin + info.url);
    assert.equal(image.status, 200);
    assert.ok((await image.arrayBuffer()).byteLength > 0);
  });
}

test('a missing share card fails the build instead of shipping a stale preview', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-share-missing-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const directory of ['blog', 'content/blog', 'content/notes', 'public/images'])
    mkdirSync(path.join(root, directory), { recursive: true });
  writeFileSync(path.join(root, 'main.js'), 'document.documentElement.dataset.entry = "ready";');
  for (const file of ['index.html', 'blog/index.html', '404.html'])
    writeFileSync(path.join(root, file), shell.replace('/assets/blog.js', '/main.js'));
  writeFileSync(path.join(root, 'content/blog/post.md'), '---\ntitle: Post\n---\n\nBody');
  writeFileSync(path.join(root, 'public/images/summer-sky.webp'), 'fake sky bytes');
  const blog = articlesPlugin({ basePath: '/blog/' });
  const notes = articlesPlugin({
    collection: 'notes',
    directory: 'content/notes',
    moduleId: 'virtual:notes',
  });
  await assert.rejects(
    build({
      root,
      configFile: false,
      appType: 'mpa',
      logLevel: 'silent',
      plugins: [blog, notes, sharePlugin([blog.api, notes.api], { siteUrl })],
      build: {
        rolldownOptions: {
          input: ['index.html', 'blog/index.html', '404.html'].map((file) => path.join(root, file)),
        },
      },
    }),
    /缺少/,
  );
});

test('every published document ships a current 1200x630 share card', () => {
  const publicRoot = path.join(webRoot, 'public');
  for (const { id, directory } of cardCollections) {
    const catalog = buildArticleCatalog(path.join(repoRoot, directory), () => {}, {
      collection: id,
    });
    for (const item of catalog.articles) {
      const info = requireCard(item, id, { publicRoot });
      assert.deepEqual(
        jpegSize(readFileSync(info.file)),
        { width: 1200, height: 630 },
        info.relative,
      );
    }
  }
  for (const site of cardSites) {
    const { file } = requireSiteCard({ publicRoot, site });
    assert.deepEqual(jpegSize(readFileSync(file)), { width: 1200, height: 630 }, site);
  }
  const stars = readFileSync(path.join(publicRoot, skyCard.relative));
  assert.deepEqual(jpegSize(stars), { width: 1200, height: 630 });
});

test('the star page shows its own card, and the other whole pages the card of the site', () => {
  const publicDir = path.join(webRoot, 'public');
  const plugin = sharePlugin([], { siteUrl, extraPages: ['/observatory/', '/sky/'] });
  plugin.configResolved({ root: webRoot, base: '/', publicDir });
  const imageOf = (page) => {
    const { tags } = plugin.transformIndexHtml.handler('<head></head>', { path: page });
    return tags.find(({ attrs }) => attrs.property === 'og:image').attrs.content;
  };
  assert.equal(imageOf('/sky/index.html'), new URL(skyCard.url, siteUrl).href);
  const cardOf = (site) => new URL(siteCard({ publicRoot: publicDir, site }).url, siteUrl).href;
  for (const page of ['', 'observatory/'])
    assert.equal(imageOf(`/${page}index.html`), cardOf('home'));
  for (const [site, name] of [
    ['blog', 'Alicia’s Blog'],
    ['wiki', 'Alicia’s Wiki'],
  ]) {
    const side = sharePlugin([{ basePath: '/' }], { siteUrl, site, name });
    side.configResolved({ root: webRoot, base: '/', publicDir });
    const { tags } = side.transformIndexHtml.handler('<head></head>', { path: '/index.html' });
    const said = (property) => tags.find(({ attrs }) => attrs.property === property).attrs.content;
    assert.equal(said('og:image'), cardOf(site));
    assert.equal(said('og:site_name'), name);
  }
});
