import fs from 'node:fs';
import path from 'node:path';
import { decodeHTML } from 'entities';
import { lockedDescription, lockedTitle } from '../../src/config/locked.mjs';
import { decodeSlug } from '../../src/config/sharing.mjs';
import { published } from '../../src/config/sites.mjs';
import { lastModified } from './metadata.mjs';
import { escapeHtml } from './text.mjs';
import {
  collectionById,
  requireCard,
  requireSiteCard,
  sharePath,
  shareSegments,
  skyCard,
  skyDigest,
} from '../share/spec.mjs';

export const SITE_TITLE = 'Alicia · Small steps under a wide blue sky';
export const SITE_DESCRIPTION =
  'Alicia is learning numerical and parallel computing properly, from circuit simulators to processors, and keeps a blog and a wiki along the way.';

/** Vite reports entry paths with and without the file name, depending on the mode. */
export const entryRoute = (pathname) => pathname.replace(/index\.html$/, '');

const metaTag = (attribute, key, content) =>
  '    <meta ' + attribute + '="' + key + '" content="' + escapeHtml(content) + '" />';

export const jsonLd = (value) =>
  JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
const jsonLdTag = (value) =>
  '    <script type="application/ld+json">' + jsonLd(value) + '</script>';

/** Open Graph and Twitter tags that every document rewrites, with the value each one takes. */
const headTags = [
  ['property', 'og:title', (page) => page.title],
  ['property', 'og:description', (page) => page.description],
  ['property', 'og:type', () => 'article'],
  ['property', 'og:url', (page) => page.canonical],
  ['property', 'og:image', (page) => page.image],
  ['property', 'og:image:alt', (page) => page.cardAlt],
  ['name', 'twitter:title', (page) => page.title],
  ['name', 'twitter:description', (page) => page.description],
  ['name', 'twitter:image', (page) => page.image],
  ['name', 'twitter:image:alt', (page) => page.cardAlt],
];

/** Each replaced tag in replacement order, with the markup a document puts in its place. */
const slots = [
  {
    label: '<title>',
    pattern: /<title>[^<]*<\/title>/,
    render: (page) => '<title>' + escapeHtml(page.title) + '</title>',
  },
  {
    label: 'description',
    pattern: /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    render: (page) =>
      '    <meta name="description" content="' + escapeHtml(page.description) + '" />',
  },
  {
    label: 'canonical',
    pattern: /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    render: (page) => '    <link rel="canonical" href="' + escapeHtml(page.canonical) + '" />',
  },
  ...headTags.map(([attribute, key, value]) => ({
    label: key,
    pattern: new RegExp('<meta\\s+' + attribute + '="' + key + '"\\s+content="[^"]*"\\s*/?>'),
    render: (page) => metaTag(attribute, key, value(page)),
  })),
  {
    label: '<noscript>',
    // Prettier may keep the closing ">" of the noscript tag on its own line.
    pattern: /<noscript\b[^>]*>[\s\S]*?<\/noscript\s*>/,
    render: (page) =>
      '<noscript>' +
      escapeHtml(page.title) +
      ' — ' +
      escapeHtml(page.description) +
      ' <a href="' +
      escapeHtml(page.canonical) +
      '">Open the article</a>.</noscript>',
  },
  {
    label: '</head>',
    pattern: /<\/head>/,
    render: (page) => page.articleMeta + page.preloads + '\n  </head>',
  },
];

/**
 * Locate the replaced tags once per entry shell rather than twice per document.
 * Each pattern runs on the shell as rewritten so far, exactly like successive
 * single replacements, but leaves a NUL-delimited slot number behind; rendering
 * a document then only joins the static text around its own values.
 */
function compileShell(shell) {
  if (shell.includes('\0')) throw new Error('分享页模板不能包含 NUL 字符');
  let marked = shell;
  slots.forEach(({ label, pattern }, index) => {
    if (!pattern.test(marked))
      throw new Error('分享页模板缺少 ' + label + '，请检查对应的 HTML 入口是否仍然包含该标签');
    marked = marked.replace(pattern, '\0' + index + '\0');
  });
  const parts = marked.split('\0');
  return {
    text: parts.filter((_part, index) => index % 2 === 0),
    renders: parts
      .filter((_part, index) => index % 2 === 1)
      .map((slot) => slots[Number(slot)].render),
  };
}

export function articleHead(article, card, { siteUrl, collection: id, basePath = '/' }) {
  const collection = collectionById.get(id);
  if (!collection) throw new Error('未知的文章集合：' + id);
  const site = new URL(siteUrl);
  const locked = article.locked === true;
  const title = article.unlisted ? lockedTitle(collection.id) : article.title;
  const description = locked
    ? lockedDescription(collection.id)
    : article.description || collection.tagline;
  const canonical = new URL(sharePath(basePath, article.slug), site).href;
  const image = new URL(card.url, site).href;
  const author = article.author || 'Alicia';
  const publishedTime = article.unlisted ? undefined : new Date(article.date).toISOString();
  const modifiedTime = article.unlisted ? undefined : lastModified(article);
  const sectionLabel = article.unlisted
    ? undefined
    : collection.sections.byId(article.section).label;
  const ld = locked
    ? undefined
    : {
        '@context': 'https://schema.org',
        '@type': collection.id === 'notes' ? 'TechArticle' : 'BlogPosting',
        headline: article.title,
        description,
        url: canonical,
        mainEntityOfPage: canonical,
        image,
        datePublished: publishedTime,
        dateModified: modifiedTime,
        author: {
          '@type': 'Person',
          name: author,
          ...(author === 'Alicia' && { url: published.home }),
        },
        articleSection: sectionLabel,
        ...(article.tags.length && { keywords: article.tags }),
        ...(article.lang && { inLanguage: article.lang }),
        ...(article.wordCount > 0 && { wordCount: article.wordCount }),
      };
  return {
    title: title + collection.titleSuffix,
    description,
    canonical,
    image,
    cardAlt: locked ? SITE_TITLE : 'Share card for ' + article.title,
    locked,
    publishedTime,
    modifiedTime,
    sectionLabel,
    ld,
  };
}

/**
 * Article-specific head, cloned into a real static page for every published
 * document. Compile one entry shell, then render each document of the collection.
 * `preload(article)` adds the links that fetch the document's own files early.
 *
 * A locked document's page says only what its listing entry does, with the site's card, and
 * that it is locked; an unlisted one's page does not even give its title.
 */
export function createSharePage(
  shell,
  { siteUrl, collection: id = 'blog', basePath = '/', preload = () => '' },
) {
  const { text, renders } = compileShell(shell);
  return (article, card) => {
    const head = articleHead(article, card, { siteUrl, collection: id, basePath });
    const { locked, publishedTime, modifiedTime, sectionLabel, ld } = head;
    const page = {
      ...head,
      articleMeta: [
        ...(locked
          ? [metaTag('name', 'robots', 'noindex'), metaTag('name', 'locked-article', 'true')]
          : []),
        ...(publishedTime
          ? [
              metaTag('property', 'article:published_time', publishedTime),
              metaTag('property', 'article:modified_time', modifiedTime),
            ]
          : []),
        ...(ld ? [metaTag('name', 'author', ld.author.name)] : []),
        ...(sectionLabel ? [metaTag('property', 'article:section', sectionLabel)] : []),
        ...(ld
          ? [...article.tags.map((tag) => metaTag('property', 'article:tag', tag)), jsonLdTag(ld)]
          : []),
      ].join('\n'),
      preloads: preload(article),
    };
    let html = text[0];
    renders.forEach((render, index) => {
      html += render(page) + text[index + 1];
    });
    return html;
  };
}

// ContentPage imports these styles for documents with formulas.
const formulaStyles = 'node_modules/katex/dist/katex.min.css';

/**
 * Once a document page's script runs, it fetches the reader, the document itself and, with
 * formulas, their styles. Naming those files in the page lets the browser fetch them
 * alongside the script instead of after it. Files the entry shell already names are left
 * out, and so is every other document. A locked document's page fetches what opens it,
 * `lockedReader`, instead, and nothing that tells what it holds.
 */
export function pagePreloads(bundle, { root, base = '/', lockedReader }) {
  const chunks = new Map();
  let formulas;
  for (const output of Object.values(bundle)) {
    if (output.type === 'chunk' && output.facadeModuleId) chunks.set(output.facadeModuleId, output);
    if (
      output.type === 'asset' &&
      output.originalFileNames?.some((name) => name.endsWith(formulaStyles))
    )
      formulas = output.fileName;
  }
  return (shell, { moduleId, reader }, article) => {
    const named = new Set([...shell.matchAll(/\s(?:src|href)="([^"]*)"/g)].map(([, url]) => url));
    const scripts = new Set();
    const styles = new Set();
    const visit = (chunk) => {
      if (!chunk || scripts.has(chunk.fileName)) return;
      scripts.add(chunk.fileName);
      for (const file of chunk.viteMetadata?.importedCss ?? []) styles.add(file);
      for (const file of chunk.imports) visit(bundle[file]);
    };
    if (reader) visit(chunks.get(path.resolve(root, reader)));
    if (article.locked) {
      if (lockedReader) visit(chunks.get(path.resolve(root, lockedReader)));
    } else {
      visit(chunks.get(`\0${moduleId}/entry/${encodeURIComponent(article.slug)}`));
      if (article.hasMath && formulas) styles.add(formulas);
    }
    const links = (files, attributes) =>
      [...files]
        .map((file) => base + file)
        .filter((url) => !named.has(url))
        .map((url) => '\n    <link ' + attributes + ' crossorigin href="' + escapeHtml(url) + '">');
    return [
      ...links(scripts, 'rel="modulepreload"'),
      ...links(styles, 'rel="preload" as="style"'),
    ].join('');
  };
}

/** One document from one shell; builds reuse createSharePage across a collection. */
export const sharePageHtml = (shell, article, { card, ...options }) =>
  createSharePage(shell, options)(article, card);

/**
 * Every published document gets a real static page and a matching title card, so
 * link previews and crawlers never need JavaScript. Entry pages carry the site
 * defaults; each clone rewrites them for one article. `lockedReader` is the module that
 * opens locked documents; `site` is the one its own card stands for, and `name` what it is called.
 */
export function sharePlugin(
  collections,
  {
    siteUrl,
    site: whole = 'home',
    name = 'Alicia',
    title: siteTitle = SITE_TITLE,
    lockedReader = /** @type {string | undefined} */ (undefined),
    extraPages = /** @type {string[]} */ ([]),
  },
) {
  const site = new URL(siteUrl);
  const routes = new Map(
    ['/', ...extraPages, ...collections.map((collection) => collection.basePath)].map((route) => [
      route,
      route === '/' ? site.href : new URL(route, site).href,
    ]),
  );
  let publicRoot = 'public';
  let root;
  let base;
  let sky;
  let siteCard;
  const readSky = () => (sky ??= skyDigest(publicRoot));
  const readSiteCard = () =>
    (siteCard ??= requireSiteCard({ publicRoot, sky: readSky(), site: whole }));
  const cardTags = (html, route) => {
    const { url, alt = siteTitle } = route === '/sky/' ? skyCard : readSiteCard();
    const image = new URL(url, site).href;
    const title = decodeHTML(
      html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/)?.[1] || SITE_TITLE,
    );
    const description = decodeHTML(
      html.match(/<meta\s+property="og:description"\s+content="([^"]*)"/)?.[1] || SITE_DESCRIPTION,
    );
    return [
      { tag: 'meta', attrs: { property: 'og:image', content: image } },
      { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
      { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
      { tag: 'meta', attrs: { property: 'og:image:alt', content: alt } },
      { tag: 'meta', attrs: { property: 'og:site_name', content: name } },
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      { tag: 'meta', attrs: { name: 'twitter:title', content: title } },
      { tag: 'meta', attrs: { name: 'twitter:description', content: description } },
      { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
      { tag: 'meta', attrs: { name: 'twitter:image:alt', content: alt } },
    ];
  };

  /** Only the addresses of documents; every other path keeps Vite's behaviour. */
  const matchShare = (pathname) => {
    for (const collection of collections) {
      const { basePath } = collection;
      if (!pathname.startsWith(basePath)) continue;
      const rest = pathname.slice(basePath.length).replace(/(^|\/)index\.html$/, '$1');
      const encoded = rest.slice(0, -1);
      if (!rest.endsWith('/') || !encoded) continue;
      const slug = decodeSlug(encoded);
      return slug === undefined ? undefined : { collection, slug };
    }
    return undefined;
  };

  // A locked document shows the site's card: its own would show what it is about.
  const cardFor = (article, { collection }) =>
    article.locked
      ? readSiteCard()
      : requireCard(article, collection, { publicRoot, sky: readSky() });

  const pageFile = (basePath, slug) =>
    basePath.slice(1) + shareSegments(slug).join('/') + '/index.html';

  return {
    name: 'site-share',
    // Post order so the built entry pages already exist in the bundle when the
    // static share pages are cloned from them.
    enforce: 'post',
    configResolved(config) {
      publicRoot = config.publicDir;
      root = config.root;
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const route = entryRoute(context.path);
        const canonical = routes.get(route);
        if (!canonical) return html;
        return {
          html,
          tags: [
            { tag: 'link', attrs: { rel: 'canonical', href: canonical }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:url', content: canonical }, injectTo: 'head' },
            ...cardTags(html, route).map((tag) => ({ ...tag, injectTo: 'head' })),
          ],
        };
      },
    },
    generateBundle(_options, bundle) {
      const preloads = pagePreloads(bundle, { root, base, lockedReader });
      for (const collection of collections) {
        const { collection: id, basePath, readCatalog } = collection;
        const shell = bundle[basePath.slice(1) + 'index.html']?.source;
        if (typeof shell !== 'string')
          throw new Error('分享页需要先构建 ' + basePath + 'index.html 入口');
        // Compiled after the first card check, so a missing card is still reported first.
        let render;
        for (const article of readCatalog().articles) {
          const card = cardFor(article, collection);
          render ??= createSharePage(shell, {
            siteUrl,
            collection: id,
            basePath,
            preload: (document) => preloads(shell, collection, document),
          });
          this.emitFile({
            type: 'asset',
            fileName: pageFile(basePath, article.slug),
            source: render(article, card),
          });
        }
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        let pathname;
        try {
          pathname = new URL(req.url, 'http://localhost').pathname;
        } catch {
          return next();
        }
        const { collection, slug } = matchShare(pathname) ?? {};
        if (!collection) return next();
        try {
          const article = collection.readArticle(slug);
          if (!article) return next();
          const { collection: id, basePath } = collection;
          const shell = await fs.promises.readFile(
            path.join(server.config.root, basePath, 'index.html'),
            'utf8',
          );
          const card = cardFor(article, collection);
          const html = sharePageHtml(await server.transformIndexHtml(basePath, shell), article, {
            siteUrl,
            collection: id,
            basePath,
            card,
          });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(req.method === 'HEAD' ? undefined : html);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
