import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  symlinkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildArticleCatalog } from '../scripts/content/catalog.mjs';
import { buildDocumentCatalog } from '../scripts/documents/catalog.mjs';
import { articleHead, jsonLd, SITE_TITLE } from '../scripts/content/share.mjs';
import { documentPaths, serveDocuments } from '../scripts/content/routes.mjs';
import { published } from '../src/config/sites.mjs';
import { feedFormats } from '../src/config/feeds.mjs';
import { sharePath } from '../src/config/sharing.mjs';
import { lockedDescription } from '../src/config/locked.mjs';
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

test('article metadata uses the canonical address and escapes structured data', () => {
  const options = { siteUrl, collection: 'blog' };
  const head = articleHead(article, card, options);
  assert.equal(head.title, 'A < B & "C" · Alicia’s Blog');
  assert.equal(head.canonical, new URL('/nested/%E4%B8%AD%E6%96%87%20note/', siteUrl).href);
  assert.equal(head.image, new URL(card.url, siteUrl).href);
  assert.equal(head.ld['@type'], 'BlogPosting');
  assert.equal(head.ld.headline, article.title);
  assert.equal(head.ld.url, head.canonical);
  assert.equal(head.ld.image, head.image);
  assert.equal(head.ld.author.name, 'Alicia');
  assert.deepEqual(head.ld.keywords, article.tags);
  const note = { ...article, title: 'Note </script><script>', lang: 'zh', wordCount: 420 };
  const data = jsonLd(articleHead(note, card, { siteUrl, collection: 'notes' }).ld);
  assert.doesNotMatch(data, /[<>&]/);
  const ld = JSON.parse(data);
  assert.equal(ld['@type'], 'TechArticle');
  assert.equal(ld.headline, note.title);
  assert.equal(ld.inLanguage, 'zh');
  assert.equal(ld.wordCount, 420);
  assert.throws(
    () => articleHead(article, card, { siteUrl, collection: 'missing' }),
    /未知的文章集合/,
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

test('every published document ships a current 1200x630 share card', () => {
  const publicRoot = path.join(webRoot, 'public');
  for (const { id, directory } of cardCollections) {
    const root = path.join(repoRoot, directory);
    const catalog =
      id === 'docs'
        ? buildDocumentCatalog(root, undefined, publicRoot)
        : buildArticleCatalog(root, undefined, { collection: id });
    for (const item of catalog.articles) {
      const info =
        id === 'docs'
          ? {
              file: path.join(publicRoot, decodeURIComponent(item.share.image)),
              relative: item.share.image,
            }
          : requireCard(item, id, { publicRoot });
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

test('development uses the same document paths as the static build', () => {
  const listed = [{ slug: '中文 note' }, { slug: 'a/%20?#' }, { slug: 'listed', locked: true }];
  const unlisted = ['hidden'];
  const paths = documentPaths(listed, unlisted);
  const catalog = {
    articles: [...listed, { slug: 'hidden', locked: true }].map((item) => ({
      ...item,
      share: { path: sharePath('/', item.slug) },
    })),
  };
  const serve = serveDocuments({ readCatalog: () => catalog });
  for (const { params, props } of paths) {
    const real = sharePath('/', props.slug);
    const req = { url: real + '?from=index' };
    serve(req, null, () => {});
    assert.equal(req.url, sharePath('/', params.slug) + '?from=index');
    if (props.slug !== '中文 note') assert.ok(!params.slug.includes(props.slug));
    req.url = real + 'index.html';
    serve(req, null, () => {});
    assert.equal(req.url, sharePath('/', params.slug));
  }
});

// Build the actual blog with its Astro layout, routes and plugins, away from the author's files.
test('Astro publishes one page and card per post and keeps locked pages private', (t) => {
  // Astro takes a file for one of its own only when the site and node_modules share a first folder,
  // which a temporary one elsewhere need not.
  mkdirSync(path.join(webRoot, '.astro'), { recursive: true });
  const root = mkdtempSync(path.join(webRoot, '.astro/test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const web = path.join(root, 'web');
  for (const name of [
    'scripts',
    'sites/blog',
    'src',
    'package.json',
    'tsconfig.json',
    'public/fonts/words',
    'public/images',
    'public/giscus',
    'public/favicon.svg',
    'public/apple-touch-icon.png',
    'public/sw.js',
    'public/offline.html',
  ])
    cpSync(path.join(webRoot, name), path.join(web, name), {
      recursive: true,
      filter: (file) => !['node_modules', '.astro'].includes(path.basename(file)),
    });
  symlinkSync(path.join(webRoot, 'node_modules'), path.join(web, 'node_modules'), 'dir');
  const write = (file, source) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, source);
  };
  const blog = path.join(root, 'content/blog');
  const locked = path.join(root, 'content/locked/blog');
  const slugs = ['nested/中文 note', '100% ready', 'literal%20name', 'hash#query?'];
  for (const slug of slugs) write(path.join(blog, slug + '.md'), '# Encoded title\n\nBody text.');
  write(path.join(blog, 'draft.md'), '---\ndraft: true\n---\n# Draft');
  write(
    path.join(blog, 'post.md'),
    [
      '---',
      'title: A < B & "C"',
      'description: Summary & more',
      'section: life',
      'tags: [life, 中文]',
      'date: 2026-01-02',
      'updated: 2026-02-03T12:00:00+08:00',
      '---',
      '',
      'Visible body with $x$.',
    ].join('\n'),
  );
  for (const slug of ['listed-canary', 'hidden-canary'])
    write(
      path.join(locked, slug + '.md'),
      [
        '---',
        'title: ' + (slug === 'listed-canary' ? 'A walk in the rain' : 'CANARY-UNLISTED'),
        'unlisted: ' + (slug === 'hidden-canary'),
        'description: CANARY-DESC',
        'tags: [canary-tag]',
        'author: CanaryAuthor',
        'section: life',
        '---',
        '',
        'CANARY-BODY with $x^{271828}$.',
      ].join('\n'),
    );

  const build = () =>
    spawnSync(
      process.execPath,
      ['node_modules/astro/bin/astro.mjs', 'build', '--root', 'sites/blog', '--silent'],
      {
        cwd: web,
        encoding: 'utf8',
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', CI: 'true' },
      },
    );
  const missing = build();
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /缺少分享图/);
  assert.doesNotMatch(missing.stdout + missing.stderr, /canary/i);

  const publicRoot = path.join(web, 'public');
  const cards = new Map();
  for (const item of buildArticleCatalog(blog).articles) {
    const info = articleCard(item, 'blog', { publicRoot });
    write(info.file, 'fixture picture');
    cards.set(item.slug, info);
  }
  const result = build();
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /canary/i);
  const dist = path.join(web, 'dist/blog');
  const read = (name) => readFileSync(path.join(dist, name), 'utf8');
  const page = (slug) => read(path.join(slug, 'index.html'));
  const listing = page('');
  assert.match(listing, /name="twitter:title" content="Alicia’s Blog"/);
  assert.doesNotMatch(listing, /hidden-canary|CANARY-UNLISTED/);
  for (const slug of ['draft', 'missing', 'deep/missing'])
    assert.ok(!existsSync(path.join(dist, slug, 'index.html')));
  for (const slug of [...slugs, 'post', 'listed-canary', 'hidden-canary']) {
    const html = page(slug);
    const canonical = new URL(sharePath('/', slug), published.blog).href;
    assert.deepEqual(
      [...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map((m) => m[1]),
      [canonical],
    );
    assert.ok(html.includes(`property="og:url" content="${canonical}"`));
    assert.match(html, /property="og:type" content="article"/);
    for (const { path: href, type } of feedFormats)
      assert.ok(html.includes(`rel="alternate" type="${type}"`) && html.includes(`href="${href}"`));
    const picture = cards.get(slug) ?? siteCard({ publicRoot, site: 'blog' });
    const url = new URL(picture.url, published.blog);
    assert.equal(url.search + url.hash, '');
    assert.ok(html.includes(`property="og:image" content="${url.href}"`));
    assert.ok(html.includes(`name="twitter:image" content="${url.href}"`));
    assert.ok(readFileSync(path.join(dist, decodeURIComponent(url.pathname))).length);
    if (cards.has(slug)) {
      assert.match(html, /<article class="article-body"/);
      assert.match(html, /component-url="\/assets\/PostReader\./);
      if (slug !== 'post') assert.match(html, /<title>Encoded title · Alicia’s Blog<\/title>/);
    } else {
      assert.ok(html.includes(`content="${lockedDescription('blog')}"`));
      assert.ok(html.includes(`property="og:image:alt" content="${SITE_TITLE}"`));
      assert.match(html, /<meta name="robots" content="noindex"/);
      assert.match(html, /<meta name="locked-article" content="true"/);
      assert.match(html, /component-url="\/assets\/LockedPost\./);
      assert.doesNotMatch(
        html,
        /CANARY-|CanaryAuthor|271828|name="author"|article:tag|ld\+json|<article class="article-body"|font-family:KaTeX_|rel="modulepreload"[^>]*\/entry\//i,
      );
    }
  }
  const post = page('post');
  assert.match(post, /<title>A &lt; B &amp; &quot;C&quot; · Alicia’s Blog<\/title>/);
  assert.match(post, /property="og:title" content="A < B &amp; &quot;C&quot; · Alicia’s Blog"/);
  assert.match(post, /property="article:published_time" content="2026-01-02T00:00:00.000Z"/);
  assert.match(post, /property="article:modified_time" content="2026-02-03T04:00:00.000Z"/);
  assert.match(post, /property="article:section" content="Life"/);
  assert.match(post, /name="author" content="Alicia"/);
  assert.match(post, /property="article:tag" content="中文"/);
  assert.match(post, /<style data-page>[\s\S]*?font-family:KaTeX_/);
  assert.doesNotMatch(
    post.replace(
      /<noscript><link rel="stylesheet" href="\/assets\/slices[^"]+\.css" media="all"\s*\/?><\/noscript>/g,
      '',
    ),
    /<link rel="stylesheet"(?![^>]*media="print")/,
  );
  const math = page('listed-canary').match(/\/assets\/katex[^"]+?\.css/);
  assert.ok(math && existsSync(path.join(dist, math[0])), 'Locked formulas still need their file');
  const sheet = read(math[0]);
  assert.equal(sheet.match(/@font-face\{/g).length, 20);
  assert.equal(sheet.match(/\.woff2\)/g).length, 20);
  assert.match(sheet, /\.mathbb\b/);
  assert.doesNotMatch(post, /KaTeX_AMS|\.mathbb\b/);
  assert.match(post, /KaTeX_Math/);
  assert.doesNotMatch(sheet + post, /data:font|\.(?:ttf|woff)\b/);
  const fonts = readdirSync(path.join(dist, 'assets')).filter((name) => name.startsWith('KaTeX_'));
  assert.equal(fonts.length, 20);
  for (const font of fonts) assert.ok(font.endsWith('.woff2') && sheet.includes('/assets/' + font));
  assert.match(page('listed-canary'), /<title>A walk in the rain · Alicia’s Blog<\/title>/);
  assert.match(
    page('listed-canary'),
    /article:published_time.*article:modified_time.*article:section/s,
  );
  assert.match(page('hidden-canary'), /<title>A locked post · Alicia’s Blog<\/title>/);
  assert.doesNotMatch(page('hidden-canary'), /article:/);
  for (const file of ['sitemap.xml', 'rss.xml', 'atom.xml']) {
    assert.match(read(file), /\/post\//);
    assert.doesNotMatch(read(file), /canary|draft|A walk in the rain/i);
  }
});
