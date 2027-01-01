import { articleHead } from '../content/share.mjs';

export function documentHead(document, card, { siteUrl }) {
  const head = articleHead(
    document,
    { url: document.share.image || card.url },
    { siteUrl, collection: 'docs' },
  );
  const paper = document.section === 'papers';
  const contentUrl = new URL(document.pdf.url, siteUrl).href;
  const ld = {
    ...head.ld,
    '@type': paper ? 'ScholarlyArticle' : 'LearningResource',
    encoding: {
      '@type': 'MediaObject',
      contentUrl,
      encodingFormat: 'application/pdf',
      contentSize: document.pdf.bytes + ' bytes',
    },
  };
  /** @type {[name: string, content: string][]} */
  const citations = [];
  if (paper) {
    if (document.authors.length)
      ld.author = document.authors.map((name) => ({ '@type': 'Person', name }));
    citations.push(['citation_title', document.title]);
    for (const author of document.authors.length ? document.authors : ['Alicia'])
      citations.push(['citation_author', author]);
    citations.push(
      ['citation_publication_date', document.date.slice(0, 10).replaceAll('-', '/')],
      ['citation_pdf_url', contentUrl],
    );
    for (const { label, href } of document.links) {
      if (label === 'DOI') citations.push(['citation_doi', href.slice('https://doi.org/'.length)]);
      if (label === 'arXiv')
        citations.push(['citation_arxiv_id', href.slice('https://arxiv.org/abs/'.length)]);
    }
  }
  return { ...head, ld, citations };
}
