import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeHTML } from 'entities';
import { published } from '../../src/config/sites.mjs';
import { readImageSize } from '../content/images.mjs';
import { documentHead } from './head.mjs';

const tagAttr = (source, tag, match, attr, label) => {
  const values = [...source.matchAll(new RegExp(`<${tag}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi'))]
    .filter(([open]) => match.test(open))
    .map(([open]) => open.match(new RegExp(`\\s${attr}="([^"]*)"`, 'i'))?.[1])
    .filter((value) => value !== undefined)
    .map(decodeHTML);
  assert.equal(values.length, 1, label);
  return values[0];
};

const titleOf = (source, label) => {
  const values = [...source.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map(([, text]) =>
    decodeHTML(text),
  );
  assert.equal(values.length, 1, label);
  return values[0];
};

const wordFonts = (html) =>
  [...html.matchAll(/@font-face\s*\{[^}]*\/fonts\/words\/[^}]*\}/g)].map(([face]) => face).sort();

export function checkDocumentLinks(html, page) {
  assert.doesNotMatch(html, /<astro-island\b/i, page);
  for (const [tag] of html.matchAll(/<(?:a|link)\b[^>]*>/gi)) {
    const href = tag.match(/\shref="([^"]*)"/i)?.[1];
    if (!href || !/\.pdf(?:[?#]|$)/i.test(decodeHTML(href))) continue;
    assert.match(tag, /^<a\s/i, page);
    assert.match(tag, /\sdata-astro-reload(?:=""|="true")?(?=[\s>])/, page);
    assert.match(tag, /\sdata-astro-prefetch="false"/, page);
  }
}

const outlineLinks = (html) =>
  [
    ...html.matchAll(
      /<a\b((?:[^>"']|"[^"]*"|'[^']*')*\sclass="[^"]*\bdoc-outline-link\b[^"]*"(?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/a>/g,
    ),
  ].map(([, attrs, inner]) => {
    const href = decodeHTML(attrs.match(/\shref="([^"]*)"/)?.[1] ?? '');
    const spans = [...inner.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/g)].map(([, text]) =>
      decodeHTML(text).trim(),
    );
    return [href, spans[0], spans[1]];
  });

function checkReadingPage(document, root, bytes, head, docHtml, readHtml) {
  const { share, pdf, pages, needs } = document;
  const readPath = share.path + 'read/';
  checkDocumentLinks(readHtml, readPath);
  const readHead = readHtml.split('</head>', 1)[0];
  assert.equal(tagAttr(readHead, 'link', /\srel="canonical"/i, 'href', readPath), head.canonical);
  assert.equal(
    tagAttr(readHead, 'meta', /\sproperty="og:url"/i, 'content', readPath),
    head.canonical,
  );
  assert.equal(titleOf(readHead, readPath), head.title);
  assert.equal(
    tagAttr(readHead, 'meta', /\sproperty="og:title"/i, 'content', readPath),
    head.title,
  );
  assert.equal(
    tagAttr(readHead, 'meta', /\sname="twitter:title"/i, 'content', readPath),
    head.title,
  );
  assert.equal(
    tagAttr(readHead, 'meta', /\sproperty="og:image"/i, 'content', readPath),
    head.image,
  );
  assert.equal(
    tagAttr(readHead, 'meta', /\sname="twitter:image"/i, 'content', readPath),
    head.image,
  );
  assert.equal(
    tagAttr(readHead, 'meta', /\sname="twitter:card"/i, 'content', readPath),
    'summary_large_image',
  );
  assert.doesNotMatch(readHtml, /application\/ld\+json/i, readPath);
  assert.doesNotMatch(readHtml, /<meta\b[^>]*\sname="citation_/i, readPath);
  assert.deepEqual(wordFonts(readHtml), wordFonts(docHtml), readPath);

  assert.match(readHtml, /<h1 class="article-title"/, readPath);
  const hrefs = [...readHtml.matchAll(/\shref="([^"]*)"/g)].map(([, href]) => decodeHTML(href));
  assert.ok(hrefs.includes(share.path), readPath);
  assert.ok(hrefs.includes(pdf.url), readPath);
  const place = readHtml.match(
    /<(?:[^>"']|"[^"]*"|'[^']*')*\sclass="[^"]*\bpdf-pages\b[^"]*"(?:[^>"']|"[^"]*"|'[^']*')*>/,
  )?.[0];
  assert.ok(place, readPath);
  assert.equal(decodeHTML(place.match(/\sdata-pdf="([^"]*)"/)?.[1] ?? ''), pdf.url, readPath);
  assert.equal(place.match(/\sdata-bytes="(\d+)"/)?.[1], String(bytes), readPath);
  assert.equal(decodeHTML(place.match(/\sdata-text="([^"]*)"/)?.[1] ?? ''), pdf.text, readPath);
  const textFile = path.join(root, decodeURIComponent(pdf.text));
  assert.ok(fs.existsSync(textFile), readPath + ': missing text index ' + pdf.text);
  assert.equal(JSON.parse(fs.readFileSync(textFile, 'utf8')).length, pages.length, pdf.text);
  const boxes = [...readHtml.matchAll(/\sdata-box="([^"]*)"/g)].map(([, box]) => box);
  assert.deepEqual(
    boxes,
    pages.map(({ left, top, width, height }) => [left, top, width, height].join(' ')),
    readPath,
  );
  // What PDF.js will ask for is fetched ahead, and is there.
  for (const url of needs) {
    assert.ok(hrefs.includes(url), readPath + ': ' + url);
    assert.ok(fs.existsSync(path.join(root, url)), url);
  }

  const places = new Set(
    [...readHtml.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => '#' + decodeHTML(id)),
  );
  const entries = document.outline.flatMap((item) => [item, ...item.items]);
  const expected = entries.map(({ title, page, y }) => [
    `#page=${page}` + (y ? `&y=${y}` : ''),
    title,
    String(page),
  ]);
  assert.deepEqual(outlineLinks(readHtml), expected, readPath);
  for (const [hash] of expected) assert.ok(places.has(hash), readPath + hash);
  assert.deepEqual(
    outlineLinks(docHtml),
    expected.map(([hash, ...words]) => [readPath + hash, ...words]),
    share.path,
  );
  if (expected.length) assert.match(readHtml, /<nav\b[^>]*\saria-label="[^"]+"/, readPath);
}

export function checkDocumentPage(document, root, listing, html, ld) {
  const { share, pdf, section } = document;
  const reading = `href="${share.path}read/"`;
  assert.ok(listing.includes(reading), share.path);
  assert.match(html, /<h1 class="article-title"/, share.path);
  assert.ok(html.includes(`<a class="button button-primary" ${reading}`), share.path);
  if (document.html) {
    const words = html.match(/<div class="doc-words"[^>]*>\s*/);
    assert.ok(words && html.startsWith(document.html, words.index + words[0].length), share.path);
  }
  const seen = new Set();
  for (const [, srcset] of html.matchAll(/<(?:source|img)\b[^>]*\ssrcset="([^"]+)"/g)) {
    for (const candidate of srcset.split(',')) {
      const match = candidate
        .trim()
        .match(/^(\/assets\/first-page\.[a-f0-9]+\.(avif|webp)) (\d+)w$/);
      if (!match) continue;
      const [, url, format, width] = match;
      assert.equal(readImageSize(path.join(root, url))?.width, Number(width), url);
      seen.add(format + width);
    }
  }
  assert.deepEqual(seen, new Set(['avif700', 'avif1400', 'webp700', 'webp1400']), share.path);
  if (document.latex) {
    assert.ok(html.includes(`href="${document.latex.url}"`), document.latex.url);
    assert.ok(listing.includes(`href="${document.latex.url}"`), document.latex.url);
  }
  const file = path.join(root, decodeURIComponent(pdf.url));
  const bytes = fs.statSync(file).size;
  assert.ok(bytes > 0, pdf.url);
  const head = documentHead(
    { ...document, pdf: { ...pdf, bytes } },
    { url: share.image },
    { siteUrl: published.docs },
  );
  assert.equal(
    ld['@type'],
    section === 'papers' ? 'ScholarlyArticle' : 'LearningResource',
    share.path,
  );
  assert.deepEqual(ld, head.ld, share.path);
  const citations = [...html.matchAll(/<meta name="(citation_[^"]+)" content="([^"]*)"/g)].map(
    ([, name, content]) => [name, decodeHTML(content)],
  );
  assert.deepEqual(citations, head.citations, share.path);
  assert.equal(titleOf(html.split('</head>', 1)[0], share.path), head.title);
  const readFile = path.join(root, decodeURIComponent(share.path).slice(1), 'read/index.html');
  assert.ok(fs.existsSync(readFile), 'Missing reading page: ' + share.path + 'read/');
  checkReadingPage(document, root, bytes, head, html, fs.readFileSync(readFile, 'utf8'));
}
