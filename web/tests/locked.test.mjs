import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { build, createLogger, createServer } from 'vite';
import { mockApiPlugin } from '../scripts/api/mock.mjs';
import { buildArticleCatalog } from '../scripts/content/catalog.mjs';
import { readLevels } from '../scripts/content/levels.mjs';
import { articlesPlugin } from '../scripts/content/plugin.mjs';
import { privatePlugin, readPrivate } from '../scripts/content/private.mjs';
import { createSharePage, pagePreloads, SITE_TITLE } from '../scripts/content/share.mjs';
import { renderSitemap } from '../scripts/content/sitemap.mjs';
import { blogFeed } from '../src/config/feeds.mjs';
import { lockedDescription } from '../src/config/locked.mjs';

const siteUrl = 'https://example.com/';

function fixture(t, files) {
  const root = mkdtempSync(path.join(tmpdir(), 'alicia-locked-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, contents] of Object.entries(files)) {
    const absolute = path.join(root, file);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, contents);
  }
  return realpathSync(root);
}

// Everything a locked post holds besides its listed title: none of it may be in the built site.
const secrets = [
  'CANARY-DESC',
  'canary-tag',
  'CanaryAuthor',
  'CANARY-HEADING',
  'CANARY-BODY',
  '271828',
  'canary-plan',
  'CANARY-PDF',
  'CANARY-UNLISTED',
  'CANARY-HIDDEN',
  'x7k2q',
];

/** One public post, a listed locked post with a photo and a file, and an unlisted locked one. */
async function lockedSite(t) {
  const root = fixture(t, {
    'index.html':
      '<html><head><title>Fixture</title></head><body><script type="module" src="./main.js"></script></body></html>',
    'main.js': [
      "import articles, { loadArticle } from 'virtual:articles';",
      "import search from 'virtual:articles/search';",
      "import titles from 'virtual:articles/titles';",
      "import latest from 'virtual:articles/latest';",
      'console.log(articles, search, titles, latest);',
      "loadArticle('open');",
    ].join('\n'),
    'content/blog/open.md': '---\ntitle: Open post\ndate: 2026-01-01\n---\n\nOpen body.',
    'content/locked/blog/trip.md': [
      '---',
      'title: A walk in the rain',
      'date: 2026-02-01',
      'description: CANARY-DESC',
      'tags: [canary-tag]',
      'author: CanaryAuthor',
      '---',
      '',
      '## CANARY-HEADING',
      '',
      'CANARY-BODY with $x^{271828}$.',
      '',
      '![Rain](./assets/rain.png)',
      '',
      '[The plan](./assets/canary-plan.pdf), [a hidden note](./x7k2q.md), [an open post](./open.md)',
    ].join('\n'),
    'content/locked/blog/x7k2q.md':
      '---\ntitle: CANARY-UNLISTED\ndate: 2026-03-01\nunlisted: true\n---\n\nCANARY-HIDDEN body.',
    'content/locked/blog/assets/canary-plan.pdf': '%PDF-1.4 CANARY-PDF',
  });
  await sharp({ create: { width: 8, height: 6, channels: 3, background: '#3a8de0' } })
    .png()
    .toFile(path.join(root, 'content/locked/blog/assets/rain.png'));
  return root;
}

/** The content plugin with the locked posts, and the plugin that keeps their text aside. */
function lockedPlugins(options) {
  const articles = articlesPlugin({
    lockedDirectory: 'content/locked/blog',
    lockedLevels: 'content/locked/access.yml',
    publicLog: false,
    ...options,
  });
  return [articles, privatePlugin([articles.api])];
}

const buildSite = (root, options, customLogger = createLogger('silent')) =>
  build({
    root,
    configFile: false,
    logLevel: 'silent',
    customLogger,
    cacheDir: path.join(root, 'cache'),
    plugins: lockedPlugins(options),
    build: { rolldownOptions: { input: path.join(root, 'index.html') } },
  });

const builtFiles = (directory) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

/** Fails if a file of the built site holds one of `words`, or a copy of `photo`. */
function assertPublic(dist, words, photo) {
  for (const file of builtFiles(dist)) {
    const contents = readFileSync(file);
    const text = contents.toString('utf8');
    const label = path.relative(dist, file);
    for (const word of words) assert.ok(!text.includes(word), `${label} holds ${word}`);
    assert.ok(!contents.includes(photo), `${label} holds the photo`);
    assert.ok(!text.includes(photo.toString('base64')), `${label} holds the photo`);
  }
}

test('locked documents join their collection under the rules that keep them private', (t) => {
  const read = (files) => {
    const root = fixture(t, files);
    return buildArticleCatalog(path.join(root, 'blog'), undefined, {
      lockedRoot: path.join(root, 'locked'),
    });
  };
  const { articles } = read({
    'blog/open.md': '# Open\n\nOpen body.',
    'locked/trip.md': '---\nlocked: true\n---\n# Trip\n\n[Open](open.md) [Hidden](x7k2q.md)',
    'locked/x7k2q.md': '---\nunlisted: true\n---\n# Hidden\n\n[Trip](trip.md)',
  });
  const bySlug = new Map(articles.map((article) => [article.slug, article]));
  assert.deepEqual(
    Object.fromEntries(articles.map(({ slug, locked, unlisted }) => [slug, [locked, unlisted]])),
    { open: [undefined, undefined], trip: [true, undefined], x7k2q: [true, true] },
  );
  // A public document never names a locked one that links to it.
  assert.deepEqual(bySlug.get('open').backlinks, []);
  assert.deepEqual(bySlug.get('trip').backlinks, ['x7k2q']);
  assert.deepEqual(bySlug.get('x7k2q').backlinks, ['trip']);
  // Without the private repository, the public documents build alone.
  const root = fixture(t, { 'blog/open.md': '# Open' });
  assert.deepEqual(
    buildArticleCatalog(path.join(root, 'blog'), undefined, {
      lockedRoot: path.join(root, 'locked'),
    }).articles.map((article) => article.slug),
    ['open'],
  );

  for (const [files, message] of [
    [{ 'blog/a.md': '---\nlocked: true\n---\n# A' }, /^a\.md: 公开目录里的文章任何人都能读到/],
    [
      { 'locked/b.md': '---\nlocked: false\n---\n# B' },
      /^私密文章 b\.md: 私密文章目录里的文章总要登录才能读/,
    ],
    [{ 'blog/a.md': '---\nunlisted: true\n---\n# A' }, /^a\.md: unlisted 只能用于私密文章/],
    [{ 'locked/b.md': '---\nunlisted: "true"\n---\n# B' }, /必须是布尔值/],
    [
      { 'blog/same.md': '# Public', 'locked/same.md': '# Locked' },
      /文章地址重复：same，私密文章不能与公开文章同名/,
    ],
    [
      { 'blog/a.md': '# A\n\n[Secret](trip.md)', 'locked/trip.md': '# Trip' },
      /^a\.md: 公开文章不能用文件链接 trip\.md 指向私密文章，请改用它的网址，例如 \/blog\/<地址>\//,
    ],
    [{ 'locked/b.md': '# B\n\n[Gone](gone.md)' }, /^私密文章 b\.md: 链接 gone\.md 指向不存在/],
  ])
    assert.throws(() => read(files), { message }, JSON.stringify(files));
});

test('a public build log says a locked document has an error, never which one or what', (t) => {
  const read = (files, publicLog) => () => {
    const root = fixture(t, files);
    return buildArticleCatalog(path.join(root, 'blog'), undefined, {
      lockedRoot: path.join(root, 'locked'),
      publicLog,
    });
  };
  for (const [files, detail] of [
    // YAML quotes the lines around a problem.
    [
      { 'locked/canary-yaml.md': '---\ntitle: Trip\ndescription: CANARY-DESC: oops\n---\n# Trip' },
      /^私密文章 canary-yaml\.md: front matter 格式有误：Nested mappings .* at line 3, column \d+:\n\ndescription: CANARY-DESC: oops\n/,
    ],
    [
      { 'locked/canary-tag.md': '---\ntitle: !CANARY-TITLE\n---\n# Trip' },
      /^私密文章 canary-tag\.md: front matter 格式有误：Unresolved tag: !CANARY-TITLE at line 2/,
    ],
    [
      { 'locked/canary-photo.md': '![Rain](./canary-rain.png)' },
      /^私密文章 canary-photo\.md: 找不到文章附件 canary-rain\.png/,
    ],
    [
      { 'locked/canary-link.md': '[Gone](./canary-gone.md)' },
      /^私密文章 canary-link\.md: 链接 \.\/canary-gone\.md 指向不存在/,
    ],
    [
      { 'locked/canary-figure.md': '<figure data-figure="canary-figure"></figure>' },
      /^私密文章 canary-figure\.md: 未知的交互图 canary-figure/,
    ],
  ]) {
    const name = Object.keys(files)[0];
    // A local build shows the error itself.
    assert.throws(read(files, false), { message: detail }, name);
    assert.throws(
      read(files, true),
      (error) => {
        assert.match(
          error.message,
          /^私密文章有误：构建日志是公开的，这里不显示是哪一篇、错在哪里/,
        );
        // Nothing printed with it names or quotes the document either.
        assert.doesNotMatch(String(error.stack), /canary/i);
        assert.equal(error.cause, undefined);
        return true;
      },
      name,
    );
  }
  // A public document's errors say everything, as the document does.
  assert.throws(read({ 'blog/open.md': '[Gone](./gone.md)' }, true), {
    message: /^open\.md: 链接 \.\/gone\.md 指向不存在/,
  });
});

test('a locked page says only what its listing does, and an unlisted one not even its title', () => {
  const shell =
    '<!doctype html>\n<html lang="en">\n  <head>\n    ' +
    [
      '<meta name="description" content="Listing" />',
      '<meta property="og:title" content="Alicia’s Blog" />',
      '<meta property="og:description" content="Listing" />',
      '<meta property="og:type" content="website" />',
      '<link rel="canonical" href="https://example.com/" />',
      '<meta property="og:url" content="https://example.com/" />',
      '<meta property="og:image" content="https://example.com/images/share/site.aaa.jpg" />',
      '<meta property="og:image:alt" content="Alicia" />',
      '<meta name="twitter:title" content="Alicia’s Blog" />',
      '<meta name="twitter:description" content="Listing" />',
      '<meta name="twitter:image" content="https://example.com/images/share/site.aaa.jpg" />',
      '<meta name="twitter:image:alt" content="Alicia" />',
    ].join('\n    ') +
    '\n    <title>Alicia’s Blog</title>\n  </head>\n  <body>\n    <div id="root"></div>\n' +
    '    <noscript>Please enable JavaScript to read the blog.</noscript>\n' +
    '    <script type="module" src="/assets/blog.js"></script>\n  </body>\n</html>\n';
  const render = createSharePage(shell, { siteUrl });
  const card = { url: '/images/share/site.bbb.jpg' };
  const trip = {
    slug: 'trip',
    title: 'A walk in the rain',
    description: 'CANARY-DESC',
    author: 'CanaryAuthor',
    tags: ['canary-tag'],
    date: '2026-01-02',
    updated: '',
    section: 'life',
    locked: true,
  };
  const listed = render(trip, card);
  assert.ok(listed.includes('<title>A walk in the rain · Alicia’s Blog</title>'));
  assert.ok(listed.includes(`content="${lockedDescription('blog')}"`));
  assert.ok(listed.includes('content="https://example.com/images/share/site.bbb.jpg"'));
  assert.ok(listed.includes(`property="og:image:alt" content="${SITE_TITLE}"`));
  assert.match(listed, /<meta name="robots" content="noindex"/);
  assert.match(listed, /<meta name="locked-article" content="true"/);
  assert.match(listed, /article:published_time.*\n.*article:modified_time.*\n.*article:section/);
  assert.doesNotMatch(listed, /CANARY|canary|name="author"|article:tag/i);

  const unlisted = render(
    { ...trip, slug: 'x7k2q', title: 'CANARY-UNLISTED', unlisted: true },
    card,
  );
  assert.ok(unlisted.includes('<title>A locked post · Alicia’s Blog</title>'));
  assert.match(unlisted, /<meta name="robots" content="noindex"/);
  assert.match(unlisted, /<meta name="locked-article" content="true"/);
  assert.doesNotMatch(unlisted, /CANARY|canary|article:|name="author"/i);

  // Locked documents stay out of the sitemap.
  const sitemap = renderSitemap(
    [{ basePath: '/', articles: [{ slug: 'open', date: '2026-01-01', updated: '' }, trip] }],
    siteUrl,
  );
  assert.ok(sitemap.includes('<loc>https://example.com/open/</loc>'));
  assert.doesNotMatch(sitemap, /trip/);
});

test('a locked page fetches what opens it, and nothing of what it holds', () => {
  const chunk = (fileName, facadeModuleId, imports = [], css = []) => ({
    type: 'chunk',
    fileName,
    facadeModuleId,
    imports,
    viteMetadata: { importedCss: new Set(css) },
  });
  const outputs = [
    chunk('assets/blog.js', '/site/blog/index.html', ['assets/shared.js']),
    chunk('assets/shared.js', null),
    chunk('assets/Reader.js', '/site/blog/ArticleReader.tsx', ['assets/shared.js']),
    chunk(
      'assets/Locked.js',
      '/site/src/content/locked/LockedArticle.tsx',
      ['assets/shared.js', 'assets/client.js'],
      ['assets/Locked.css'],
    ),
    chunk('assets/client.js', null),
    chunk('assets/trip.js', '\0virtual:articles/entry/trip'),
    {
      type: 'asset',
      fileName: 'assets/katex.css',
      originalFileNames: ['node_modules/katex/dist/katex.min.css'],
    },
  ];
  const preloads = pagePreloads(
    Object.fromEntries(outputs.map((output) => [output.fileName, output])),
    { root: '/site', base: '/', lockedReader: 'src/content/locked/LockedArticle.tsx' },
  );
  const entry =
    '<script type="module" crossorigin src="/assets/blog.js"></script>' +
    '<link rel="modulepreload" crossorigin href="/assets/shared.js">';
  const links = (html) =>
    [...html.matchAll(/\n {4}<link ([^>]*) crossorigin href="([^"]+)">/g)].map(
      ([, attributes, href]) => attributes + ' ' + href,
    );
  const blog = { moduleId: 'virtual:articles', reader: 'blog/ArticleReader.tsx' };
  const article = { slug: 'trip', locked: true, hasMath: true };
  assert.deepEqual(links(preloads(entry, blog, article)), [
    'rel="modulepreload" /assets/Reader.js',
    'rel="modulepreload" /assets/Locked.js',
    'rel="modulepreload" /assets/client.js',
    'rel="preload" as="style" /assets/Locked.css',
  ]);
});

test('a build keeps what locked documents hold out of the site, for the sign-in service', async (t) => {
  const root = await lockedSite(t);
  await buildSite(root, { feed: blogFeed });
  const dist = path.join(root, 'dist');
  const photo = readFileSync(path.join(root, 'content/locked/blog/assets/rain.png'));
  assertPublic(dist, secrets, photo);
  for (const feed of ['rss.xml', 'atom.xml']) {
    const xml = readFileSync(path.join(dist, feed), 'utf8');
    assert.match(xml, /Open post/);
    assert.doesNotMatch(xml, /A walk in the rain/);
  }
  // The listing gives a listed one's title.
  const scripts = builtFiles(dist)
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  assert.ok(scripts.includes('A walk in the rain'));

  // Beside the site: every page, the locked ones' text, and their photos and files.
  const kept = path.join(root, 'dist-private');
  const { manifest, documents, files } = readPrivate(kept);
  assert.deepEqual(manifest.levels, ['friends']);
  assert.deepEqual(
    manifest.pages.map(({ path, title, level }) => [path, title, level]),
    [
      ['/blog/x7k2q/', 'CANARY-UNLISTED', 'friends'],
      ['/blog/trip/', 'A walk in the rain', 'friends'],
      ['/blog/open/', 'Open post', null],
    ],
  );
  const [hidden, trip, open] = manifest.pages.map(
    ({ document }) => document && JSON.parse(documents.get(document)),
  );
  assert.equal(open, undefined);
  assert.equal(hidden.title, 'CANARY-UNLISTED');
  assert.deepEqual(
    [trip.title, trip.description, trip.tags, trip.author],
    ['A walk in the rain', 'CANARY-DESC', ['canary-tag'], 'CanaryAuthor'],
  );
  for (const field of ['searchText', 'locked', 'level', 'unlisted', 'share'])
    assert.ok(!(field in trip), field);
  assert.match(trip.html, /CANARY-BODY/);
  assert.match(trip.html, /class="katex/);
  assert.match(trip.html, /href="\/x7k2q\/"/);
  assert.match(trip.html, /href="\/open\/"/);
  const [, rain] = /<img src="(\/api\/private\/files\/[0-9a-f]{16}\.png)"/.exec(trip.html);
  const [, plan] = /href="(\/api\/private\/files\/[0-9a-f]{16}\.pdf)"/.exec(trip.html);
  assert.deepEqual(trip.files, { [rain]: 'rain.png', [plan]: 'canary-plan.pdf' });
  const named = (url) => path.basename(url);
  assert.deepEqual(manifest.files, {
    [named(rain)]: { type: 'image/png', level: 'friends' },
    [named(plan)]: { type: 'application/pdf', level: 'friends' },
  });
  assert.deepEqual(readFileSync(files.get(named(rain))), photo);
  assert.equal(readFileSync(files.get(named(plan)), 'utf8'), '%PDF-1.4 CANARY-PDF');
  // No one but their owner reads them, and another build leaves nothing of this one behind.
  for (const file of builtFiles(kept)) assert.equal(statSync(file).mode & 0o777, 0o600, file);
  rmSync(path.join(root, 'content/locked'), { recursive: true });
  await buildSite(root, { feed: blogFeed });
  assert.deepEqual(
    builtFiles(kept).map((file) => path.relative(kept, file)),
    ['manifest.json'],
  );
});

test('what a site keeps from the public is never written inside it', async (t) => {
  const root = await lockedSite(t);
  for (const directory of ['dist', 'dist/private', '.']) {
    const articles = articlesPlugin({ lockedDirectory: 'content/locked/blog', publicLog: false });
    await assert.rejects(
      build({
        root,
        configFile: false,
        logLevel: 'silent',
        plugins: [articles, privatePlugin([articles.api], { directory })],
        build: { rolldownOptions: { input: path.join(root, 'index.html') } },
      }),
      /私有目录不能和网站的构建目录重叠/,
      directory,
    );
  }
});

/** The dev server of a site, with the stand-in for the sign-in service; its messages go to `notes`. */
async function serveSite(t, root) {
  const notes = [];
  const logger = createLogger('silent');
  logger.info = (message) => notes.push(message);
  const plugins = lockedPlugins();
  const server = await createServer({
    root,
    configFile: false,
    appType: 'custom',
    customLogger: logger,
    cacheDir: path.join(root, 'cache'),
    plugins: [...plugins, mockApiPlugin(plugins[1].api)],
    server: { host: '127.0.0.1', port: 0, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  return {
    module: async (id) => (await server.transformRequest(id)).code,
    /** What the stand-in answers at `url` to one of its readers, or to no one. */
    ask: (url, reader) =>
      fetch(origin + url, { headers: reader ? { cookie: `mock-session=${reader}` } : {} }),
  };
}
const documentUrl = (pathname) => `/api/private/document?path=${encodeURIComponent(pathname)}`;

test('the dev server lists locked documents, and opens them for signed-in readers alone', async (t) => {
  const root = await lockedSite(t);
  const { module, ask } = await serveSite(t, root);
  const exported = async (id) => JSON.parse(/export default (.*);/.exec(await module(id))[1]);

  const listing = await module('virtual:articles');
  for (const secret of secrets) assert.ok(!listing.includes(secret), secret);
  assert.ok(!listing.includes('virtual:articles/entry/trip'));
  const [trip, open] = JSON.parse(/^const articles = (.*);$/m.exec(listing)[1]);
  assert.equal(open.slug, 'open');
  assert.equal(trip.title, 'A walk in the rain');
  assert.equal(trip.locked, true);
  const shown = ['slug', 'title', 'date', 'updated', 'pin', 'section', 'locked'];
  const placeholders = Object.fromEntries(
    Object.entries(trip).filter(([field]) => !shown.includes(field)),
  );
  assert.deepEqual(placeholders, {
    description: '',
    tags: [],
    format: 'Markdown',
    lang: '',
    readingMinutes: 0,
    wordCount: 0,
    hasMath: false,
  });
  const search = await module('virtual:articles/search');
  assert.match(search, /Open body/);
  for (const secret of [...secrets, '"trip"']) assert.ok(!search.includes(secret), secret);
  assert.deepEqual(await exported('virtual:articles/titles'), [
    ['trip', 'A walk in the rain'],
    ['open', 'Open post'],
  ]);
  assert.deepEqual(await exported('virtual:articles/latest'), {
    slug: 'trip',
    title: 'A walk in the rain',
    date: '2026-02-01',
  });
  // The home page's short list says no more of a locked document than the list of posts does.
  const [newest] = await exported('virtual:articles/recent');
  assert.deepEqual(newest, {
    slug: 'trip',
    title: 'A walk in the rain',
    date: '2026-02-01',
  });
  for (const secret of secrets)
    assert.ok(!(await module('virtual:articles/recent')).includes(secret), secret);
  for (const slug of ['trip', 'x7k2q'])
    await assert.rejects(
      module(`virtual:articles/entry/${slug}`),
      /Locked articles have no module/,
    );

  const trips = documentUrl('/blog/trip/');
  assert.equal((await ask(trips)).status, 401);
  assert.equal((await ask(trips, 'guest')).status, 403);
  const { html } = await (await ask(trips, 'friend')).json();
  assert.match(html, /CANARY-BODY/);
  const [, photo] = /<img src="([^"]+)"/.exec(html);
  assert.equal((await ask(photo)).status, 401);
  assert.deepEqual(
    Buffer.from(await (await ask(photo, 'friend')).arrayBuffer()),
    readFileSync(path.join(root, 'content/locked/blog/assets/rain.png')),
  );
});

test('locked documents pick a level, and name only the documents their readers can open', (t) => {
  const levelsFile = (contents) => {
    const root = fixture(t, { 'access.yml': contents });
    return path.join(root, 'access.yml');
  };
  assert.deepEqual(readLevels(path.join(tmpdir(), 'alicia-no-such-levels.yml')), []);
  assert.deepEqual(readLevels(levelsFile('levels: [friends, " family "]\n')), [
    'friends',
    'family',
  ]);
  for (const [contents, message] of [
    ['levels: canary-a', /请从低到高列出等级名/],
    ['levels: []', /请从低到高列出等级名/],
    ['levels: [canary-a, ""]', /请从低到高列出等级名/],
    ['levels: [canary-a, 2]', /请从低到高列出等级名/],
    ['level: [canary-a]', /请从低到高列出等级名/],
    ['levels: [canary-a, canary-b, canary-a]', /等级名不能重复/],
    ['levels: [canary-a, Canary]', /等级名要和登录服务里的分组名相同/],
    ['levels: [canary-a, canary b]', /等级名要和登录服务里的分组名相同/],
    ['levels: [canary-a\nb: [', /^access\.yml: 格式有误，请检查第 2 行$/],
    // YAML would warn, quoting the line, that it dropped the name's tag.
    ['levels: [canary-a, !canary-b]', /^access\.yml: 格式有误，请检查第 1 行$/],
  ]) {
    const error = (() => {
      try {
        readLevels(levelsFile(contents), 'access.yml');
      } catch (error) {
        return error;
      }
    })();
    assert.match(error?.message ?? '', message, contents);
    // Build logs are public: an error names the file, never a level.
    assert.doesNotMatch(error.message, /canary/, contents);
  }

  const read = (files, levels = ['friends', 'family']) => {
    const root = fixture(t, files);
    return buildArticleCatalog(path.join(root, 'blog'), undefined, {
      lockedRoot: path.join(root, 'locked'),
      levels,
    });
  };
  const { articles } = read({
    'blog/open.md': '# Open\n\n[Walk](/blog/walk/) [Home](/blog/home/)',
    'locked/walk.md': '---\naccess: friends\n---\n# Walk\n\n[Home](home.md) [Open](open.md)',
    'locked/home.md': '---\naccess: family\n---\n# Home\n\n[Walk](walk.md) [Open](open.md)',
    'locked/more.md': '# More\n\n[Walk](walk.md) [Home](home.md)',
  });
  const bySlug = new Map(articles.map((article) => [article.slug, article]));
  assert.deepEqual(
    Object.fromEntries(articles.map(({ slug, level, access }) => [slug, [level, access]])),
    {
      open: [undefined, undefined],
      walk: [0, undefined],
      home: [1, undefined],
      more: [0, undefined],
    },
  );
  // A lower document never names a higher one that links to it.
  assert.deepEqual(bySlug.get('open').backlinks, []);
  assert.deepEqual(bySlug.get('walk').backlinks.sort(), ['more', 'open']);
  assert.deepEqual(bySlug.get('home').backlinks.sort(), ['more', 'open', 'walk']);

  for (const [files, message] of [
    [{ 'blog/a.md': '---\naccess: family\n---\n# A' }, /^a\.md: access 只能用于私密文章/],
    [
      { 'locked/b.md': '---\naccess: famliy\n---\n# B' },
      /^私密文章 b\.md: access 写的等级不在 content\/locked\/access\.yml 里/,
    ],
    [{ 'locked/b.md': '---\naccess: 2\n---\n# B' }, /access 必须是字符串/],
  ]) {
    assert.throws(() => read(files), { message }, JSON.stringify(files));
    assert.throws(() => read(files, []), { message }, JSON.stringify(files));
  }
});

// The levels' own names: they stay in the private repository.
const levelNames = ['canary-friends', 'canary-family'];

/** A public post, a post of the lower level and one of the higher, both showing one photo. */
async function levelSite(t) {
  const root = fixture(t, {
    'index.html':
      '<html><head><title>Fixture</title></head><body><script type="module" src="./main.js"></script></body></html>',
    'main.js': "import articles from 'virtual:articles';\nconsole.log(articles);",
    'content/blog/open.md': '---\ntitle: Open post\ndate: 2026-01-01\n---\n\nOpen body.',
    'content/locked/access.yml': `levels: [${levelNames.join(', ')}]\n`,
    'content/locked/blog/walk.md': [
      '---',
      'title: A walk with friends',
      'date: 2026-02-01',
      '---',
      '',
      'LOW-BODY, [home](./home.md).',
      '',
      '![Shared](./assets/shared.png)',
    ].join('\n'),
    'content/locked/blog/home.md': [
      '---',
      'title: A day at home',
      'date: 2026-03-01',
      `access: ${levelNames[1]}`,
      '---',
      '',
      'HIGH-BODY, [walk](./walk.md).',
      '',
      '![Shared](./assets/shared.png)',
    ].join('\n'),
  });
  mkdirSync(path.join(root, 'content/locked/blog/assets'));
  await sharp({ create: { width: 4, height: 3, channels: 3, background: '#e0a13a' } })
    .png()
    .toFile(path.join(root, 'content/locked/blog/assets/shared.png'));
  return root;
}

test('each locked document and file is kept under the lowest level that may open it', async (t) => {
  const root = await levelSite(t);
  await buildSite(root);
  const photo = readFileSync(path.join(root, 'content/locked/blog/assets/shared.png'));
  // The site never tells one level from another, or names one.
  assertPublic(path.join(root, 'dist'), ['LOW-BODY', 'HIGH-BODY', ...levelNames], photo);

  const { manifest, documents } = readPrivate(path.join(root, 'dist-private'));
  const [low, high] = levelNames;
  assert.deepEqual(manifest.levels, levelNames);
  assert.deepEqual(
    manifest.pages.map(({ path, level }) => [path, level]),
    [
      ['/blog/home/', high],
      ['/blog/walk/', low],
      ['/blog/open/', null],
    ],
  );
  const [home, walk] = manifest.pages
    .filter(({ document }) => document)
    .map(({ document }) => JSON.parse(documents.get(document)));
  assert.match(home.html, /HIGH-BODY/);
  assert.match(walk.html, /LOW-BODY/);
  // The higher document names the lower one linking to it; the lower one does not name it.
  assert.deepEqual(home.backlinks, ['walk']);
  assert.deepEqual(walk.backlinks, []);
  // Both show one photo, which the lower level's readers may see too.
  assert.deepEqual(home.files, walk.files);
  const [shared] = Object.keys(manifest.files);
  assert.deepEqual(manifest.files, { [shared]: { type: 'image/png', level: low } });
});

test('a listing never tells one level from another', async (t) => {
  const root = await levelSite(t);
  const { module } = await serveSite(t, root);
  const listing = await module('virtual:articles');
  for (const name of levelNames) assert.ok(!listing.includes(name), name);
  const [home, walk] = JSON.parse(/^const articles = (.*);$/m.exec(listing)[1]);
  assert.deepEqual(Object.keys(home), Object.keys(walk));
  assert.ok(!('level' in home));
});

test('a public build log names no level or locked photo, and no locked document with an error', async (t) => {
  const root = await levelSite(t);
  // The photo's size reads, but no smaller copy can be made of it.
  const photo = sharp({
    create: { width: 1600, height: 1200, channels: 3, background: '#3a8de0' },
  });
  writeFileSync(
    path.join(root, 'content/locked/blog/assets/canary-broken.jpg'),
    Buffer.from(await photo.jpeg().toBuffer()).subarray(0, 700),
  );
  const photos = path.join(root, 'content/locked/blog/photos.md');
  writeFileSync(
    photos,
    [
      '# Photos',
      '<div class="article-gallery">',
      '  <figure><img src="./assets/canary-broken.jpg" alt="Broken"></figure>',
      '</div>',
    ].join('\n'),
  );
  const warnings = [];
  const logger = createLogger('silent');
  logger.warn = (message) => warnings.push(message);
  await buildSite(root, { publicLog: true }, logger);
  assert.ok(
    warnings.some((message) =>
      message.includes('Showing a photo of a locked document at full size'),
    ),
    warnings.join('\n'),
  );
  for (const message of warnings) assert.doesNotMatch(message, /canary/i);

  writeFileSync(photos, '---\ntitle: !CANARY-TITLE\n---\n# Photos');
  const error = await buildSite(root, { publicLog: true }, logger).catch((error) => error);
  assert.match(error?.message ?? '', /私密文章有误：构建日志是公开的/);
  assert.doesNotMatch(`${error.message}\n${error.stack}`, /canary/i);
});
