// Fetches small Chinese fonts that hold just the characters of what the site publishes: one pair
// for all the titles, one for each document written in Chinese, and one for the lines about the
// PDFs in their list. Without them a page of Chinese takes a megabyte of the general slices
// (src/styles/slices.css), which hold thousands of characters it does not use. Run
// `npm run fonts:words` after publishing or changing Chinese text; each release runs it too, for
// text that came without its font. A character that is not in its small font yet still comes from
// the slices, only later.
//
// Writes public/fonts/words/ and the list of its files, src/config/words.json. Locked documents
// are never read here: their characters would tell of their text.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildArticleCatalog } from './content/catalog.mjs';
import { contentRoot, webRoot } from './content/paths.mjs';
import { buildDocumentCatalog } from './documents/catalog.mjs';
import { prepareDocuments } from './documents/pdf.mjs';
import { plainText } from './content/text.mjs';
import { chinese } from './slices.mjs';
import { fetchOk } from './google-fonts.mjs';

const folder = path.join(webRoot, 'public/fonts/words');
const list = path.join(webRoot, 'src/config/words.json');
const families = { sans: 'Noto Sans SC', serif: 'Noto Serif SC' };

const documents = [];
for (const collection of ['blog', 'notes']) {
  const { articles } = buildArticleCatalog(path.join(contentRoot, collection), undefined, {
    collection,
  });
  for (const { slug, title, description = '', tags = [], html } of articles) {
    const headings = [...html.matchAll(/<h[1-6]\b[\s\S]*?<\/h[1-6]>/g)].map(([heading]) => heading);
    documents.push({
      name: `${collection}/${slug}`,
      title,
      sans: chinese([title, description, ...tags, plainText(html)].join(' ')),
      serif: chinese([title, plainText(headings.join(' '))].join(' ')),
    });
  }
}
const catalog = buildDocumentCatalog(path.join(contentRoot, 'docs'));
const { documents: pdfs } = await prepareDocuments(
  catalog,
  path.join(webRoot, 'node_modules/.vite-docs/documents'),
);
for (const { slug, title, description, tags, authors, venue, outline, html } of pdfs) {
  const headings = outline.flatMap(({ title, items }) => [
    title,
    ...items.map((item) => item.title),
  ]);
  documents.push({
    name: 'docs/' + slug,
    title,
    sans: chinese(
      [title, description, ...tags, ...authors, venue, ...headings, plainText(html)].join(' '),
    ),
    serif: chinese([title, ...headings].join(' ')),
  });
}
const inTitles = chinese(documents.map(({ title }) => title).join(''));
const wanted = new Map([['titles', { sans: inTitles, serif: inTitles }]]);
// The list of the PDFs has a line about each.
const inList = chinese(
  pdfs
    .flatMap(({ section, description, authors, venue }) => [
      section,
      description,
      ...authors,
      venue,
    ])
    .join(' '),
);
if (inList) wanted.set('docs', { sans: inList });
// A few characters are not worth a font of their own beside the titles'.
for (const { name, sans, serif } of documents)
  if (sans.length > 40)
    wanted.set(name, { sans, serif: [...serif].every((c) => inTitles.includes(c)) ? '' : serif });

const words = {};
const files = new Map();
for (const [name, sets] of [...wanted].sort(([a], [b]) => (a < b ? -1 : 1))) {
  words[name] = [];
  for (const [style, text] of Object.entries(sets)) {
    if (!text) continue;
    const family = families[style];
    // Named by what it holds: one that is there already is not fetched again.
    const digest = createHash('sha256')
      .update(family + text)
      .digest('hex');
    const file = `x${digest.slice(0, 9)}.woff2`;
    if (!files.has(file) && !fs.existsSync(path.join(folder, file))) {
      const query = `family=${family.replaceAll(' ', '+')}:wght@400..700`;
      const css = await (
        await fetchOk(`https://fonts.googleapis.com/css2?${query}&text=${encodeURIComponent(text)}`)
      ).text();
      const sources = [...css.matchAll(/url\(([^)]+)\)/g)];
      if (sources.length !== 1)
        throw new Error(`Unexpected stylesheet for the words of ${name}:\n${css}`);
      files.set(file, Buffer.from(await (await fetchOk(sources[0][1])).arrayBuffer()));
    } else if (!files.has(file)) files.set(file, null);
    words[name].push({ family, file, text });
  }
}
// Nothing is written before all of it is here, so a release that cannot fetch keeps what there was.
fs.mkdirSync(folder, { recursive: true });
for (const [file, data] of files) if (data) fs.writeFileSync(path.join(folder, file), data);
for (const file of fs.readdirSync(folder)) if (!files.has(file)) fs.rmSync(path.join(folder, file));
fs.writeFileSync(list, JSON.stringify(words, null, 2) + '\n');
console.log(`${files.size} small fonts in public/fonts/words/`);
