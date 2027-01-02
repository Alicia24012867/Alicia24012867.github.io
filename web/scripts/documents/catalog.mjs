import fs from 'node:fs';
import path from 'node:path';
import { docSections } from '../../src/config/sections.mjs';
import { sharePath } from '../../src/config/sharing.mjs';
import { textLanguage } from '../../src/content/language.mjs';
import { markQuotes, sanitizeArticleHtml } from '../content/html.mjs';
import { renderMarkdown, restoreMath } from '../content/markdown.mjs';
import {
  articleHistory,
  createArticleDateResolver,
  parseArticleSource,
  parseFrontMatter,
} from '../content/metadata.mjs';
import { createReferenceResolver } from '../content/references.mjs';
import { proseLanguage } from '../content/text.mjs';
import { articleCard, siteCard, skyDigest } from '../share/spec.mjs';

const reserved = new Set(['assets', 'fonts', 'images', 'api', 'pagefind']);
const slugOf = (stem) => stem.normalize('NFC').replace(/\s+/g, '-');
/** A file as it is published: in the folder of its document's page, and named like that. */
const published = (slug, ext) => {
  const name = path.posix.basename(slug) + '.' + ext;
  return { name, url: sharePath('/', slug) + encodeURIComponent(name) };
};
const pdfUrl = (slug) => published(slug, 'pdf').url;

const sectionOf = (stem) => docSections.resolve('', stem.normalize('NFC'));

/** A PDF, what is said of it, and for a paper its LaTeX, all three with the same name. */
function discover(root, watch) {
  const pairs = new Map();
  function walk(folder) {
    for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true })) {
      if (/^[_.]|^README\.md$/i.test(entry.name)) continue;
      const file = folder + entry.name;
      const absolute = path.join(root, file);
      if (entry.isSymbolicLink()) {
        let target;
        try {
          target = fs.realpathSync.native(absolute);
        } catch {
          throw new Error(`${file}: 无法读取符号链接，请检查它指向的文件`);
        }
        if (!target.startsWith(root + path.sep))
          throw new Error(`${file}: 符号链接不可越过 docs 目录，请把文件放在目录内`);
        if (!fs.statSync(target).isFile()) continue;
      }
      if (entry.isDirectory()) {
        walk(file + '/');
        continue;
      }
      if (!entry.isFile() && !entry.isSymbolicLink()) continue;
      const ext = /\.(pdf|md|tex|zip|tgz|tar\.gz)$/i.exec(file)?.[1].toLowerCase();
      if (!ext) continue;
      const stem = file.slice(0, -ext.length - 1);
      const part = ext === 'pdf' || ext === 'md' ? ext : 'latex';
      if (part === 'latex' && sectionOf(stem) !== 'papers') continue;
      watch(absolute);
      const pair = pairs.get(stem) ?? {};
      if (pair[part]) throw new Error(`${file}: 与 ${pair[part]} 重名，请改名`);
      pair[part] = file;
      if (part === 'latex') pair.ext = ext;
      pairs.set(stem, pair);
    }
  }
  walk('');
  return pairs;
}

function details(raw, file) {
  const authors = typeof raw.authors === 'string' ? [raw.authors] : (raw.authors ?? []);
  if (!Array.isArray(authors) || authors.some((name) => typeof name !== 'string' || !name.trim()))
    throw new Error(`${file}: authors 请写作者姓名或姓名列表`);
  for (const field of ['venue', 'doi', 'code', 'bibtex'])
    if (raw[field] != null && typeof raw[field] !== 'string')
      throw new Error(`${file}: ${field} 请写成字符串`);
  const position = raw.position ?? '';
  const placed = Number.isInteger(position) && position > 0 && position <= authors.length;
  if (!placed && (typeof position !== 'string' || /^\s*\d+\s*$/.test(position)))
    throw new Error(
      `${file}: position 请写你在 authors 里排第几（从 1 数起，不加引号），或写成文字，如 Co-first author`,
    );
  const links = [];
  const doi = raw.doi?.trim().replace(/^https:\/\/doi\.org\//i, '');
  if (raw.doi?.trim()) {
    if (!/^10\.\d+\/\S+$/.test(doi))
      throw new Error(`${file}: doi 请写成 10.1234/example 或 https://doi.org/10.1234/example`);
    links.push({ label: 'DOI', href: 'https://doi.org/' + doi });
  }
  if (raw.arxiv != null) {
    if (typeof raw.arxiv !== 'string' || !/^\d{4}\.\d{4,5}(?:v[1-9]\d*)?$/.test(raw.arxiv.trim()))
      throw new Error(`${file}: arxiv 请写成 "2401.01234"，要加引号，否则 YAML 会读成小数`);
    links.push({ label: 'arXiv', href: 'https://arxiv.org/abs/' + raw.arxiv.trim() });
  }
  const code = raw.code?.trim();
  if (code) {
    if (!/^https:\/\/[^\s/]\S*$/i.test(code) || !URL.canParse(code))
      throw new Error(`${file}: code 请写完整的 https 地址`);
    links.push({ label: 'Code', href: code });
  }
  return {
    authors: authors.map((name) => name.trim()),
    venue: raw.venue?.trim() || '',
    position: typeof position === 'string' ? position.trim() : position,
    links,
    bibtex: raw.bibtex?.trim() || '',
  };
}

function introduction(body, file, language, title) {
  const rendered = renderMarkdown(body);
  const resolve = createReferenceResolver(
    file,
    (asset) => {
      if (/\.pdf$/i.test(asset)) return pdfUrl(slugOf(asset.slice(0, -4)));
      throw new Error(`${file}: 简介不能附带文件，请将 ${asset} 改成网址`);
    },
    undefined,
    { collection: 'docs' },
  );
  const clean = sanitizeArticleHtml(rendered.html + rendered.footnotes, (href, image) => {
    if (image) throw new Error(`${file}: 简介里不能放图片，请改用文字或链接`);
    return resolve(href);
  });
  // Links in a handwritten abstract need the same protection from prefetch as the main button.
  const html = clean
    .trim()
    .replace(/<a\b[^>]*\shref="[^"?#]*\.pdf(?:[?#][^"]*)?"[^>]*>/gi, (tag) =>
      tag.replace('<a ', '<a data-astro-reload data-astro-prefetch="false" '),
    );
  const lang = language || (html ? proseLanguage(html) : textLanguage(title));
  return {
    lang,
    html: restoreMath(markQuotes(html, lang), rendered.mathHtml),
    hasMath: rendered.mathHtml.length > 0,
  };
}

export function buildDocumentCatalog(directory, watch = () => {}, publicRoot) {
  const articles = [];
  const sources = new Map();
  const folder = fs.lstatSync(directory, { throwIfNoEntry: false });
  if (!folder) return { articles, sources };
  if (!folder.isDirectory())
    throw new Error(`${directory}: 请把 PDF 放在实际的 docs 目录里，不要用文件或符号链接替代目录`);
  const root = fs.realpathSync.native(directory);
  const pairs = discover(root, watch);
  if (!pairs.size) return { articles, sources };
  const history = articleHistory(root);
  const dates = createArticleDateResolver(root, history);
  const cards = publicRoot && { publicRoot, site: 'docs', sky: skyDigest(publicRoot) };
  /** A file as old as its last commit, so that a release does not make it look new. */
  const dated = (file) => {
    const recorded = history.files.get(file);
    const mtime = recorded ? new Date(recorded.updated || recorded.date) : fs.statSync(file).mtime;
    return { file, mtime };
  };
  const seen = new Map();
  for (const [stem, { pdf, md, latex, ext }] of pairs) {
    if (!pdf && latex)
      throw new Error(
        `${latex}: 找不到同名的 PDF。LaTeX 源码要和论文的 PDF 同名，有多个文件时请打包成 .zip`,
      );
    if (!pdf) throw new Error(`${md}: 找不到同名的 PDF，请补上 ${stem}.pdf 或移走这份简介`);
    const slug = slugOf(stem);
    if (reserved.has(slug.split('/')[0].toLowerCase()))
      throw new Error(`${pdf}: 地址由网站保留，请换一个目录或文件名`);
    if (seen.has(slug)) throw new Error(`${pdf}: 与 ${seen.get(slug)} 的地址重复，请改名`);
    seen.set(slug, pdf);
    const file = md || pdf;
    const front = parseFrontMatter(md ? fs.readFileSync(path.join(root, md), 'utf8') : '', file);
    for (const field of ['locked', 'access', 'unlisted'])
      if (Object.hasOwn(front.metadata, field))
        throw new Error(`${file}: docs 目录完全公开，不支持 ${field}，请移走私密文件`);
    const parsed = parseArticleSource(front, file);
    if (!parsed) continue;
    const { metadata, body } = parsed;
    const title = metadata.title || path.posix.basename(stem).normalize('NFC').replaceAll('_', ' ');
    const absolute = path.join(root, pdf);
    const article = {
      slug,
      title,
      description: metadata.description,
      ...dates(metadata, file, absolute, {}),
      section: sectionOf(stem),
      tags: metadata.tags,
      ...details(front.metadata, file),
      pdf: published(slug, 'pdf'),
      latex: latex ? published(slug, ext) : null,
      ...introduction(body, file, metadata.lang, title),
      share: { path: sharePath('/', slug), image: '' },
    };
    if (cards) {
      const card = articleCard(article, 'docs', cards);
      article.share.image = fs.existsSync(card.file) ? card.url : siteCard(cards).url;
    }
    sources.set(slug, {
      ...dated(absolute),
      ...(latex && { latex: dated(path.join(root, latex)) }),
    });
    articles.push(article);
  }
  for (const { slug } of articles) {
    const child = slug + '/read';
    if (sources.has(child))
      throw new Error(`${seen.get(child)}: 地址与 ${seen.get(slug)} 的阅读页重复，请改名`);
  }
  articles.sort(
    (a, b) =>
      b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)) ||
      a.title.localeCompare(b.title, 'en'),
  );
  return { articles, sources };
}
