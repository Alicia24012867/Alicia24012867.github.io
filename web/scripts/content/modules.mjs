/**
 * What a listing may say about a locked document: its address, title, dates and section, with
 * placeholders for the rest, so that every reader gets one shape.
 */
function lockedSummary({ slug, title, date, updated, pin, section, share }) {
  return {
    slug,
    title,
    date,
    updated,
    pin,
    description: '',
    tags: [],
    section,
    format: 'Markdown',
    lang: '',
    readingMinutes: 0,
    wordCount: 0,
    hasMath: false,
    ...(share && { share }),
    locked: true,
  };
}

/**
 * Everything the reader of a locked document gets once it opens: `html` names its photos and
 * attachments by their private addresses, and `files` gives each one's own name, for saving it.
 */
export function lockedPayload(
  { searchText, locked, level, unlisted, share, ...article },
  html,
  files,
) {
  return { ...article, html, files };
}

/**
 * Small listing metadata and lazy, per-document payloads. The text of a locked document comes
 * from the sign-in service, never from a module; an unlisted one has only its own page.
 */
export function listingModule({ articles }, moduleId) {
  const listed = articles.filter((article) => !article.unlisted);
  const summaries = listed.map((article) => {
    if (article.locked) return lockedSummary(article);
    const { html, headings, backlinks, searchText, ...summary } = article;
    return summary;
  });
  const loaders = listed
    .filter((article) => !article.locked)
    .map(
      ({ slug }) =>
        `[${JSON.stringify(slug)}, () => import(${JSON.stringify(`${moduleId}/entry/${encodeURIComponent(slug)}`)}).then(module => module.default)]`,
    );
  return `const articles = ${JSON.stringify(summaries)};
let loaders;
export function loadArticle(slug) {
  loaders ??= new Map([${loaders.join(',')}]);
  const load = loaders.get(slug);
  return load ? load() : Promise.reject(new Error('Unknown article'));
}
export const loadSearch = () => import(${JSON.stringify(`${moduleId}/search`)}).then(module => module.default);
export default articles;`;
}

/** What a page needs that only links to a document. */
const linkTo = ({ slug, title, date }) => ({ slug, title, date });

/** The newest document alone. */
export function latestModule({ articles }) {
  const latest = articles.find((article) => !article.unlisted);
  return `export default ${JSON.stringify(latest ? linkTo(latest) : null)};`;
}

/** The newest few, for the short list of the home page. */
export function recentModule({ articles }, count = 5) {
  const recent = articles.filter((article) => !article.unlisted).slice(0, count);
  return `export default ${JSON.stringify(recent.map(linkTo))};`;
}

/** Each document's slug and title, for suggesting one to a page that got its address wrong. */
export function titlesModule({ articles }) {
  const listed = articles.filter((article) => !article.unlisted);
  return `export default ${JSON.stringify(listed.map(({ slug, title }) => [slug, title]))};`;
}

/** Full text for searching, which everyone gets: locked documents have none in it. */
export function searchModule({ articles }) {
  const open = articles.filter((article) => !article.locked);
  return `export default ${JSON.stringify(Object.fromEntries(open.map((article) => [article.slug, article.searchText])))};`;
}

export function articleModule(article, assetsByMarker) {
  const used = new Map();
  const body = { html: article.html, headings: article.headings, backlinks: article.backlinks };
  // Import only this document's assets; unrelated attachments stay out of its dependency graph.
  for (const [marker] of body.html.matchAll(/__ALICIA_ARTICLE_ASSET_\d+__/g)) {
    const file = assetsByMarker.get(marker);
    if (file && !used.has(marker)) used.set(marker, { file, name: `asset${used.size}` });
  }
  if (!used.size) return `export default ${JSON.stringify(body)};`;
  const imports = [...used.values()]
    .map(({ file, name }) => `import ${name} from ${JSON.stringify(`${file}?url`)};`)
    .join('\n');
  const urls = [...used]
    .map(([marker, { name }]) => `${JSON.stringify(marker)}: ${name}`)
    .join(',');
  // Spaces would split a srcset list, so addresses keep them percent-encoded.
  return `${imports}
const urls = {${urls}};
const body = ${JSON.stringify(body)};
body.html = body.html.replace(/__ALICIA_ARTICLE_ASSET_\\d+__/g, marker => urls[marker]?.replace(/\\s/g, encodeURIComponent).replaceAll('&', '&amp;').replaceAll('"', '&quot;') ?? marker);
export default body;`;
}
