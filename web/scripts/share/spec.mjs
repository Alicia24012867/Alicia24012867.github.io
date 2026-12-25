import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { blogSections, noteSections } from '../../src/config/sections.mjs';
import { published } from '../../src/config/sites.mjs';
import { encodeSlug, sharePath as encodeSharePath } from '../../src/config/sharing.mjs';

/**
 * Share cards are rendered by scripts/share/render_card.py and committed under
 * public/images/share/. Bump CARD_VERSION whenever the layout, palette or copy
 * changes so every card is rendered again.
 */
export const CARD_VERSION = 2;
// JPEG keeps the photo background small while every link preview understands it.
export const CARD_FORMAT = 'jpeg';
export const cardExtension = (format = CARD_FORMAT) => (format === 'jpeg' ? 'jpg' : format);
export const SHARE_DIRECTORY = 'images/share';
export const SKY_IMAGE = 'images/summer-sky.webp';
/** The star page's card is a photograph of it (scripts/share/sky.mjs). */
export const skyCard = {
  relative: SHARE_DIRECTORY + '/sky.jpg',
  url: '/' + SHARE_DIRECTORY + '/sky.jpg',
  alt: 'Stars over the sea at night, and among them a constellation in the shape of a blossom',
};

const hostOf = (/** @type {keyof typeof published} */ site) => new URL(published[site]).host;

/** What each collection says of itself on its cards and pages. Each has a site of its own. */
export const cardCollections = [
  {
    id: 'blog',
    site: 'blog',
    host: hostOf('blog'),
    directory: 'content/blog',
    eyebrow: "ALICIA'S BLOG",
    tagline: 'Code, learning, and little discoveries worth sharing.',
    titleSuffix: ' · Alicia’s Blog',
    sections: blogSections,
  },
  {
    id: 'notes',
    site: 'wiki',
    host: hostOf('wiki'),
    directory: 'content/notes',
    eyebrow: 'WIKI',
    tagline: 'Formulas, source code, APIs, and algorithms.',
    titleSuffix: ' · Alicia’s Wiki',
    sections: noteSections,
  },
];
export const collectionById = new Map(cardCollections.map((item) => [item.id, item]));

/** Slugs become real directories: refuse names that could escape the share root. */
export function shareSegments(slug) {
  const segments = String(slug).split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..'))
    throw new Error('文章地址不能作为静态分享地址：' + slug);
  return segments;
}

/** Site-absolute share address, for example /moments/. */
export function sharePath(basePath, slug) {
  shareSegments(slug);
  return encodeSharePath(basePath, slug);
}

/** Path inside public/ that holds the rendered card. */
export function cardRelative(collection, slug, digest, format = CARD_FORMAT) {
  return (
    [SHARE_DIRECTORY, collection, ...shareSegments(slug).map(encodeURIComponent)].join('/') +
    '.' +
    digest +
    '.' +
    cardExtension(format)
  );
}

export function skyDigest(publicRoot) {
  return createHash('sha256')
    .update(fs.readFileSync(path.join(publicRoot, SKY_IMAGE)))
    .digest('hex')
    .slice(0, 12);
}

/** Text drawn on the card; also the digest input, so any wording change regenerates it. */
export function cardSpec(article, collection, { host } = {}) {
  const { eyebrow, tagline, sections, host: own } = collectionById.get(collection);
  const section = sections.byId(article.section);
  return {
    eyebrow: eyebrow + ' / ' + (section.english || section.label).toUpperCase(),
    title: article.title,
    description: article.description || tagline,
    // Git dates change at commit time, after cards have already been rendered.
    signature: article.author || 'Alicia',
    footer: host ?? own,
  };
}

export function cardDigest(spec, sky) {
  return createHash('sha256')
    .update(JSON.stringify({ version: CARD_VERSION, spec, sky }))
    .digest('hex')
    .slice(0, 10);
}

/** Card location for one article, without touching the filesystem. */
export function articleCard(
  article,
  collection,
  { publicRoot, sky = skyDigest(publicRoot), host } = {},
) {
  const spec = cardSpec(article, collection, { host });
  const digest = cardDigest(spec, sky);
  const relative = cardRelative(collection, article.slug, digest);
  return {
    spec,
    digest,
    relative,
    file: path.join(publicRoot, relative),
    url: '/' + encodeSlug(relative),
  };
}

/** Listing entries carry their card so client-rendered routes can update their own preview. */
export function summaryShare(
  article,
  { collection, basePath },
  { publicRoot, sky = skyDigest(publicRoot) } = {},
) {
  return {
    path: sharePath(basePath, article.slug),
    image: articleCard(article, collection, { publicRoot, sky }).url,
  };
}

export function requireCard(article, collection, options) {
  const card = articleCard(article, collection, options);
  if (!fs.existsSync(card.file))
    throw new Error('缺少分享图 ' + card.relative + '，请运行 npm run share:cards 重新生成分享图');
  return card;
}

/** The words on the card of each site as a whole, which its pages show without one of their own. */
const siteCards = {
  home: {
    name: 'site',
    eyebrow: "ALICIA'S HOMEPAGE",
    title: 'Between code and blue skies',
    description:
      'Exploring high-performance computing, scientific computing, and machine learning.',
  },
  blog: {
    name: 'blog',
    eyebrow: "ALICIA'S BLOG",
    title: 'Stories of discovery',
    description: 'Ideas from code, moments of understanding, and everyday memories worth keeping.',
  },
  wiki: {
    name: 'wiki',
    eyebrow: "ALICIA'S WIKI",
    title: 'Connecting the pieces',
    description: 'Formulas, source code, APIs, and algorithms: knowledge kept close at hand.',
  },
};
/** @type {(keyof typeof siteCards)[]} */
export const cardSites = ['home', 'blog', 'wiki'];

export function siteCardSpec({ site = 'home', host } = {}) {
  const { eyebrow, title, description } = siteCards[site];
  return { eyebrow, title, description, signature: 'Alicia', footer: host ?? hostOf(site) };
}

export function siteCard({ publicRoot, sky = skyDigest(publicRoot), site = 'home', host } = {}) {
  const spec = siteCardSpec({ site, host });
  const digest = cardDigest(spec, sky);
  const relative =
    SHARE_DIRECTORY + '/' + siteCards[site].name + '.' + digest + '.' + cardExtension();
  return { spec, digest, relative, file: path.join(publicRoot, relative), url: '/' + relative };
}

export function requireSiteCard(options) {
  const card = siteCard(options);
  if (!fs.existsSync(card.file))
    throw new Error(
      '缺少首页分享图 ' + card.relative + '，请运行 npm run share:cards 重新生成分享图',
    );
  return card;
}
