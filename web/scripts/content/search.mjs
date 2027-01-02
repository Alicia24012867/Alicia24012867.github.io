import { blogSections, noteSections, docSections } from '../../src/config/sections.mjs';
import { sharePath } from '../../src/config/sharing.mjs';
import { entryAbout } from '../../src/documents/about.ts';
import { serveGenerated } from './serve.mjs';
import { plainText } from './text.mjs';

export const extraPages = ['/about/', '/sky/', '/guestbook/', '/observatory/'];

function summary({ slug, title, section, date }, sections) {
  return {
    path: sharePath('/', slug),
    title,
    section: sections.byId(section).label,
    date: date.slice(0, 10),
  };
}

function details(about, tags, text) {
  return { ...(about && { about }), ...(tags?.length && { tags }), ...(text && { text }) };
}

export function articlePages({ collection, readCatalog }) {
  const sections = collection === 'blog' ? blogSections : noteSections;
  return readCatalog()
    .articles.filter((article) => !article.unlisted)
    .map((article) => {
      const page = summary(article, sections);
      if (article.locked) return { ...page, locked: true };
      return { ...page, ...details(article.description, article.tags, article.searchText) };
    });
}

export function documentPages(documents) {
  return documents.map((document) => {
    const { description, html, tags, pdf, headings } = document;
    const about = entryAbout(document);
    const text = [description !== about && description, plainText(html)].filter(Boolean).join(' ');
    return {
      ...summary(document, docSections),
      ...details(about, tags, text),
      pdf: { text: pdf.text, headings },
    };
  });
}

export function searchPlugin(read) {
  const source = async () => JSON.stringify(await read());
  return {
    name: 'site-search',
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'search.json', source: await source() });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (new URL(req.url, 'http://localhost').pathname !== '/search.json') return next();
        return serveGenerated(req, res, next, 'application/json', source);
      });
    },
  };
}
