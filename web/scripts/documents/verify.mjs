import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeHTML } from 'entities';
import { published } from '../../src/config/sites.mjs';
import { readImageSize } from '../content/images.mjs';
import { documentHead } from './head.mjs';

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

export function checkDocumentPage(document, root, listing, html, ld) {
  const { share, pdf, section } = document;
  assert.ok(listing.includes(`href="${pdf.url}"`), share.path);
  assert.match(html, /<h1 class="article-title"/, share.path);
  assert.ok(html.includes(`<a class="button button-primary" href="${pdf.url}"`), share.path);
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
}
