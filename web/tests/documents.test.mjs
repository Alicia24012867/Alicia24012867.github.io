import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess, { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import sharp from 'sharp';
import { webRoot } from '../scripts/content/paths.mjs';
import { readImageSize } from '../scripts/content/images.mjs';
import { documentPaths, placeDocuments, serveDocuments } from '../scripts/content/routes.mjs';
import { buildDocumentCatalog } from '../scripts/documents/catalog.mjs';
import { documentHead } from '../scripts/documents/head.mjs';
import { prepareDocuments } from '../scripts/documents/pdf.mjs';
import { documentsPlugin } from '../scripts/documents/plugin.mjs';
import { checkDocumentLinks, checkDocumentPage } from '../scripts/documents/verify.mjs';
import { articleCard, siteCard } from '../scripts/share/spec.mjs';
import { needsSlices } from '../scripts/slices.mjs';
import { sharePath } from '../src/config/sharing.mjs';
import { published } from '../src/config/sites.mjs';
import { amount } from '../sites/docs/format.ts';
import { siteInk } from '../sites/docs/ink.ts';
import { piece, readParts } from '../sites/docs/ranges.ts';

const publicRoot = path.join(webRoot, 'public');
function fixture(t) {
  const base = path.join(webRoot, '.astro');
  fs.mkdirSync(base, { recursive: true });
  const root = fs.mkdtempSync(path.join(base, 'documents-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const docs = path.join(root, 'content/docs');
  const cache = path.join(root, 'cache');
  function write(name, source) {
    const file = path.resolve(docs, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
    return file;
  }
  const catalog = () => buildDocumentCatalog(docs, undefined, publicRoot);
  return { root, docs, cache, write, catalog, read: () => prepareDocuments(catalog(), cache) };
}

const pdfTitle = (text) =>
  /[^\x20-\x7e]/.test(text)
    ? '<FEFF' + [...text].map((ch) => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>'
    : `(${text})`;

// Two pages, a named destination, a chapter with children and a bookmark without a page.
function pdf({
  wide = false,
  both = false,
  children = 1,
  password = false,
  drawing = '',
  chapter = 'One',
  view = '/Fit',
} = {}) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Outlines 5 0 R /Dests << /end [4 0 R /Fit] >> >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wide ? '400 200' : '200 400'}] /Resources <<>> ${drawing ? '/Contents ' + (8 + children) + ' 0 R' : ''} >>`,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${both ? '400 200' : '200 400'}] /Resources <<>> >>`,
    '<< /Type /Outlines /First 6 0 R /Last 7 0 R >>',
    `<< /Title ${pdfTitle(chapter)} /Parent 5 0 R /Dest [3 0 R ${view}] /Next 7 0 R /First 8 0 R /Last ${7 + children} 0 R >>`,
    '<< /Title (Missing) /Parent 5 0 R /Dest /missing >>',
  ];
  for (let i = 0; i < children; i++)
    objects.push(
      `<< /Title (Two) /Parent 6 0 R /Dest /end ${i + 1 < children ? '/Next ' + (9 + i) + ' 0 R' : ''} >>`,
    );
  if (drawing) objects.push(`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`);
  if (password)
    objects.push(
      `<< /Filter /Standard /V 1 /R 2 /O <${'00'.repeat(32)}> /U <${'01'.repeat(32)}> /P -4 >>`,
    );
  let text = '%PDF-1.4\n';
  let table = '0000000000 65535 f \n';
  for (const [i, body] of objects.entries()) {
    table += String(text.length).padStart(10, '0') + ' 00000 n \n';
    text += `${i + 1} 0 obj\n${body}\nendobj\n`;
  }
  const encrypt = password ? `/Encrypt ${objects.length} 0 R /ID [<1234><1234>]` : '';
  return (
    text +
    `xref\n0 ${objects.length + 1}\n${table}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${encrypt} >>\nstartxref\n${text.length}\n%%EOF\n`
  );
}

const front = (fields, body = '') => `---\n${fields}\n---\n${body}`;
test('a bare PDF gets its own address, section, language and dates without a sidecar', (t) => {
  const { write, catalog } = fixture(t);
  assert.deepEqual(catalog().articles, []);
  for (const file of [
    'README.md',
    'papers/readme.MD',
    '.a.pdf',
    '_old/b.pdf',
    'other/.hidden/c.pdf',
    'other/_draft.md',
  ])
    write(file, '');
  assert.deepEqual(catalog().articles, []);
  write('summaries/课程  提要/线性_代数 #1.pdf', pdf());
  write('draft.pdf', '');
  write('draft.md', front('draft: true'));
  const [doc] = catalog().articles;
  assert.equal(catalog().articles.length, 1);
  assert.equal(doc.slug, 'summaries/课程-提要/线性_代数-#1');
  assert.equal(doc.section, 'summaries');
  assert.equal(doc.title, '线性 代数 #1');
  assert.equal(doc.lang, 'zh-CN');
  assert.match(doc.date, /^\d{4}-\d\d-\d\d$/);
  assert.equal(doc.updated, '');
  assert.equal(doc.html, '');
  assert.equal(doc.pdf.name, '线性_代数-#1.pdf');
  assert.equal(doc.pdf.url, doc.share.path + encodeURIComponent(doc.pdf.name));
  assert.equal(doc.share.image, siteCard({ site: 'docs', publicRoot }).url);
  assert.equal(articleCard(doc, 'docs', { publicRoot }).spec.eyebrow, 'DOCS / SUMMARIES');
});

test('documents sort by day then title, with NFC slugs and sanitized, typeset introductions', (t) => {
  const { write, catalog } = fixture(t);
  write('Cafe\u0301.pdf', pdf());
  write('Cafe\u0301.md', front('date: 2026-10-01T23:00:00+08:00', 'Intro.'));
  write('Methods/A.pdf', pdf());
  write(
    'Methods/A.md',
    front(
      'date: 2026-10-01\ntags: [math, math]\nlang: zh-CN\nauthors: Ada',
      'A $x$ and `y`. [Note](/notes/source/n/) [PDF](A.pdf#page=2)\n\n- **Here**\n\n<script>alert(1)</script>',
    ),
  );
  write('new.pdf', pdf());
  write('new.md', front('title: Zoom\ndate: 2026-10-02'));
  const articles = catalog().articles;
  assert.deepEqual(
    articles.map((a) => a.slug),
    ['new', 'Methods/A', 'Café'],
  );
  const [, doc, loose] = articles;
  assert.equal(loose.section, 'other');
  assert.equal(doc.section, 'Methods');
  assert.equal(doc.description, '');
  assert.equal(doc.lang, 'zh-CN');
  assert.deepEqual(doc.tags, ['math']);
  assert.deepEqual(doc.authors, ['Ada']);
  assert.equal(doc.hasMath, true);
  assert.match(doc.html, /class="katex"/);
  assert.match(doc.html, /<code>y<\/code>/);
  assert.match(doc.html, /href="https:\/\/wiki.nymphilia.com\/source\/n\/"/);
  assert.match(doc.html, /<strong>Here<\/strong>/);
  assert.doesNotMatch(doc.html, /alert/);
  assert.ok(doc.html.includes('href="/Methods/A/A.pdf#page=2"'));
  checkDocumentLinks(doc.html, doc.slug);
});

test('the introduction supplies the language before the title, leaving out code and math', (t) => {
  const { write, catalog } = fixture(t);
  write('English.pdf', pdf());
  write('English.md', '简介。 `long English code sample` $a+b+c+d$');
  assert.equal(catalog().articles[0].lang, 'zh-CN');
  write('English.md', front('title: 题目', 'An introduction.'));
  assert.equal(catalog().articles[0].lang, 'en');
  write('English.md', front('title: 题目', '  \n'));
  assert.equal(catalog().articles[0].lang, 'zh-CN');
  write('English.md', front('lang: fr', '简介。'));
  assert.equal(catalog().articles[0].lang, 'fr');
});

test('PDF history supplies the dates and its modification time survives editorial overrides', (t) => {
  const { write, catalog, root } = fixture(t);
  write('a.pdf', pdf());
  const first = '2026-09-20T12:00:00+08:00',
    last = '2026-10-21T15:42:00+08:00';
  t.mock.method(childProcess, 'execFileSync', (_cmd, args) =>
    args[0] === 'rev-parse'
      ? root + '\nrevision'
      : `@${first}\0:000000 100644 0 a A\0content/docs/a.pdf\0@${last}\0:100644 100644 a b M\0content/docs/a.pdf\0`,
  );
  const [doc] = catalog().articles;
  assert.equal(doc.date, first);
  assert.equal(doc.updated, last);
  write('a.md', front('date: 2026-01-01\nupdated: 2026-02-01'));
  assert.equal(catalog().sources.get('a').mtime.getTime(), Date.parse(last));
});

test('privacy flags fail even when false or combined with draft, before any PDF is read', async (t) => {
  const { write, read, cache } = fixture(t);
  write('secret.pdf', 'private');
  for (const field of [
    'locked: true',
    'locked: false',
    'access: friends',
    'access:',
    'unlisted: false',
    'locked: true\ndraft: true',
  ]) {
    write('secret.md', front(field));
    await assert.rejects(async () => read(), /^Error: secret\.md: .*公开/);
    assert.ok(!fs.existsSync(cache));
  }
});

test('bad sidecars name the file and explain how to fix it', (t) => {
  const { write, catalog } = fixture(t);
  write('bad.md', '');
  assert.throws(catalog, /bad\.md: .*PDF/);
  write('bad.pdf', pdf());
  for (const [fields, reason] of [
    ['arxiv: 2401.01234', /引号.*YAML.*小数/],
    ['arxiv: "bad"', /arxiv/],
    ['doi: invalid', /doi/],
    ['doi: https://doi.org/', /doi/],
    ['code: http://example.org', /https/],
    ['code: https://', /https/],
    ['authors: [Ada, 3]', /authors/],
    ['venue: 100', /venue/],
    ['bibtex: {}', /bibtex/],
    ['tags: math', /tags/],
    ['lang: English', /lang/],
    ['title: 42', /title/],
    ['draft: "true"', /draft/],
    ['date: 2025-02-29', /date/],
    ['date: 2025-02-01\nupdated: 2024-01-01', /updated/],
  ]) {
    write('bad.md', front(fields));
    assert.throws(
      catalog,
      (error) => error.message.startsWith('bad.md: ') && reason.test(error.message),
      fields,
    );
  }
  for (const body of ['![img](a.png)', '<img src="https://example.org/a.png">', '<img>']) {
    write('bad.md', body);
    assert.throws(catalog, /bad.md: .*图片/);
  }
});

test('addresses must be unique and stay clear of the site’s own folders', (t) => {
  const { write, catalog } = fixture(t);
  for (const name of ['assets', 'fonts', 'images', 'api']) {
    const file = write(name + '/a.pdf', pdf());
    assert.throws(catalog, /a.pdf: .*保留/);
    fs.unlinkSync(file);
  }
  write('a b.pdf', pdf());
  const dup = write('a-b.pdf', pdf());
  assert.throws(catalog, /\.pdf: .*地址重复/);
  fs.unlinkSync(dup);
  const clash = write('a-b/read.pdf', pdf());
  assert.throws(catalog, /a-b\/read\.pdf: .*a b\.pdf.*阅读页重复/);
  write('a-b/read.md', front('draft: true'));
  assert.equal(catalog().articles.length, 1);
  fs.unlinkSync(clash);
  fs.unlinkSync(path.join(path.dirname(clash), 'read.md'));
  write('only/read.pdf', pdf());
  assert.equal(catalog().articles.length, 2);
});

test('a paper may bring its LaTeX, as one file with the name of its PDF', (t) => {
  const { docs, write, catalog } = fixture(t);
  write('papers/a b.pdf', pdf());
  const source = write('papers/a b.TAR.GZ', 'source');
  write('papers/bare.pdf', pdf());
  // Beside anything else a source stays where it is.
  write('summaries/notes.pdf', pdf());
  write('summaries/notes.tex', 'source');
  const { articles, sources } = catalog();
  assert.deepEqual(Object.fromEntries(articles.map(({ slug, latex }) => [slug, latex])), {
    'papers/a-b': { name: 'a-b.tar.gz', url: '/papers/a-b/a-b.tar.gz' },
    'papers/bare': null,
    'summaries/notes': null,
  });
  assert.equal(sources.get('papers/a-b').latex.file, source);
  assert.equal(sources.get('papers/bare').latex, undefined);
  const second = write('papers/a b.tex', 'source');
  assert.throws(catalog, /papers\/a b\..*重名/);
  fs.unlinkSync(second);
  write('papers/steps/main.tex', 'source');
  assert.throws(catalog, /^Error: papers\/steps\/main\.tex: .*同名.*\.zip/);
  fs.rmSync(path.join(docs, 'papers/steps'), { recursive: true });
  write('papers/a b.md', front('draft: true'));
  assert.ok(!catalog().sources.has('papers/a-b'));
});

test('transfer amounts are told in megabytes', () => {
  assert.equal(amount(4_200_000, 19_400_000), '4.2 of 19.4 MB');
  assert.equal(amount(0, 500_000), '0.0 of 0.5 MB');
  assert.equal(amount(1_260_000, 1_260_000), '1.3 of 1.3 MB');
});

test('placeDocuments and serveDocuments route reading pages of odd names to their real address', async (t) => {
  const { root } = fixture(t);
  const out = path.join(root, 'dist');
  const articles = [
    { slug: 'summaries/中文-100%-?-#1', pdf: { name: '中文-100%-?-#1.pdf' } },
    { slug: 'literal%20name', pdf: { name: 'literal%20name.pdf' } },
    { slug: 'summaries/中文', pdf: { name: '中文.pdf' } },
    { slug: 'a/%20?#' },
  ].map((item) => ({ ...item, share: { path: sharePath('/', item.slug) } }));
  const paths = documentPaths(articles, []);
  const bySlug = new Map(paths.map(({ params, props }) => [props.slug, params.slug]));
  for (const { slug, pdf: file } of articles) {
    const built = path.join(out, bySlug.get(slug));
    fs.mkdirSync(built, { recursive: true });
    fs.writeFileSync(path.join(built, 'index.html'), 'doc:' + slug);
    if (file) {
      fs.mkdirSync(path.join(built, 'read'), { recursive: true });
      fs.writeFileSync(path.join(built, 'read/index.html'), 'read:' + slug);
      // Vite writes the PDF directly to the real folder before placeDocuments runs.
      fs.mkdirSync(path.join(out, slug), { recursive: true });
      fs.writeFileSync(path.join(out, slug, file.name), 'pdf:' + slug);
    }
  }
  await placeDocuments(out, articles);
  for (const { slug, pdf: file } of articles) {
    const temp = bySlug.get(slug);
    assert.equal(fs.readFileSync(path.join(out, slug, 'index.html'), 'utf8'), 'doc:' + slug);
    if (file) {
      assert.equal(
        fs.readFileSync(path.join(out, slug, 'read/index.html'), 'utf8'),
        'read:' + slug,
      );
      assert.equal(fs.readFileSync(path.join(out, slug, file.name), 'utf8'), 'pdf:' + slug);
    }
    if (temp !== slug) assert.ok(!fs.existsSync(path.join(out, temp)), temp);
  }
  const serve = serveDocuments({ readCatalog: () => ({ articles }) });
  const route = (url) => {
    const req = { url };
    serve(req, null, () => {});
    return req.url;
  };
  for (const { slug, share, pdf: file } of articles) {
    const target = sharePath('/', bySlug.get(slug));
    assert.equal(route(share.path + '?from=list'), target + '?from=list');
    if (file) {
      assert.equal(route(share.path + 'read/?v=1'), target + 'read/?v=1');
      assert.equal(route(share.path + 'read/index.html'), target + 'read/');
      const pdfAddress = share.path + encodeURIComponent(file.name);
      assert.equal(route(pdfAddress), pdfAddress);
    } else {
      assert.equal(route(share.path + 'read/'), share.path + 'read/');
    }
  }
});

test('links out of the folder cannot publish PDFs, sidecars or directories', (t) => {
  const { write, catalog, docs } = fixture(t);
  const outside = write('../elsewhere/private.pdf', pdf());
  write('safe.pdf', pdf());
  for (const name of ['leak.pdf', 'safe.md', 'folder']) {
    const link = path.join(docs, name);
    fs.symlinkSync(name === 'folder' ? path.dirname(outside) : outside, link);
    assert.throws(catalog, /不可越过 docs/);
    fs.unlinkSync(link);
  }
});

test('only papers have citation fields, one per author, and identifiers keep their digits', (t) => {
  const { write, catalog } = fixture(t);
  write('papers/test.pdf', pdf());
  write(
    'papers/test.md',
    front(
      'title: Paper\nauthors: [Ada, Bo]\ndate: 2026-10-01T00:01:00+08:00\nvenue: Preprint\ndoi: https://doi.org/10.1000/a/b\narxiv: "2401.01230"\ncode: https://example.org/\nbibtex: |\n  @article{a,\n    year=2026}',
    ),
  );
  const [doc] = catalog().articles;
  doc.pdf.bytes = 123;
  assert.equal(doc.venue, 'Preprint');
  assert.match(doc.bibtex, /\n  year=2026/);
  assert.deepEqual(
    doc.links.map((link) => link.label),
    ['DOI', 'arXiv', 'Code'],
  );
  const head = () => documentHead(doc, { url: '/card.jpg' }, { siteUrl: published.docs });
  const url = 'https://docs.nymphilia.com/papers/test/test.pdf';
  assert.deepEqual(head().citations, [
    ['citation_title', 'Paper'],
    ['citation_author', 'Ada'],
    ['citation_author', 'Bo'],
    ['citation_publication_date', '2026/10/01'],
    ['citation_pdf_url', url],
    ['citation_doi', '10.1000/a/b'],
    ['citation_arxiv_id', '2401.01230'],
  ]);
  assert.deepEqual(
    head().ld.author,
    ['Ada', 'Bo'].map((name) => ({ '@type': 'Person', name })),
  );
  assert.equal(head().ld['@type'], 'ScholarlyArticle');
  assert.deepEqual(head().ld.encoding, {
    '@type': 'MediaObject',
    contentUrl: url,
    encodingFormat: 'application/pdf',
    contentSize: '123 bytes',
  });
  doc.section = 'summaries';
  assert.deepEqual(head().citations, []);
  assert.equal(head().ld['@type'], 'LearningResource');
  assert.equal(head().ld.author.url, published.home);
});

test('PDFs have two preview sizes and at most two levels of reachable bookmarks', async (t) => {
  const { write, read, cache } = fixture(t);
  write('paper.pdf', pdf({ children: 29 }));
  write('slides.pdf', pdf({ wide: true, children: 30 }));
  const { documents, files } = await read();
  const [paper, slides] = documents;
  assert.equal(paper.pdf.pages, 2);
  assert.deepEqual(paper.outline, [
    { title: 'One', page: 1, items: Array(29).fill({ title: 'Two', page: 2 }) },
  ]);
  assert.deepEqual(slides.outline, [{ title: 'One', page: 1, items: [] }]);
  assert.deepEqual(slides.headings, [[1, 1, 'One'], ...Array(30).fill([2, 2, 'Two'])]);
  for (const { preview } of documents) {
    assert.equal(preview.width, 1400);
    assert.equal(preview.whole, preview === slides.preview);
    assert.equal(preview.height, preview.whole ? 700 : 920);
    for (const format of ['avif', 'webp']) {
      const choices = preview[format].split(', ');
      assert.equal(choices.length, 2);
      for (const [i, choice] of choices.entries()) {
        const [url, width] = choice.split(' ');
        assert.match(url, /^\/assets\/first-page\.[a-f0-9]+\.(avif|webp)$/);
        assert.ok(url.endsWith('.' + format));
        assert.equal(width, i ? '1400w' : '700w');
        assert.equal(readImageSize(files.get(url).file).width, parseInt(width));
      }
    }
  }
  assert.equal(fs.readdirSync(cache).length, 2);
  write('paper.pdf', pdf({ wide: true, children: 30 }));
  const again = await read();
  assert.deepEqual(again.documents[0].preview, slides.preview);
  assert.match(again.documents[0].pdf.text, /^\/assets\/text\.[a-f0-9]+\.json$/);
  const own = [...again.files.keys()].filter((url) => !url.startsWith('/assets/pdfjs-'));
  assert.equal(own.length, 7);
});

test('pages are shown without their margins, and whole where a colour reaches the edge', async (t) => {
  const { write, read } = fixture(t);
  const drawing = '40 100 120 200 re f';
  write('a-text.pdf', pdf({ drawing }));
  write('b-low.pdf', pdf({ drawing, view: '/XYZ 0 150 0' }));
  write('c-high.pdf', pdf({ drawing, view: '/XYZ 0 290 0' }));
  write('d-slide.pdf', pdf({ wide: true, drawing: '0.8 0.9 1 rg 0 0 400 200 re f' }));
  write('e-slides.pdf', pdf({ wide: true, both: true, drawing: '0.8 0.9 1 rg 0 0 400 200 re f' }));
  const { documents, files } = await read();
  const [text, low, high, slide] = ['a-text', 'b-low', 'c-high', 'd-slide'].map((slug) =>
    documents.find((doc) => doc.slug === slug),
  );
  const shown = { left: 39, top: 98, width: 122, height: 205 };
  const empty = { left: 0, top: 0, width: 200, height: 24 };
  assert.deepEqual(text.pages, [shown, empty]);
  assert.deepEqual(slide.pages, [{ left: 0, top: 0, width: 400, height: 200, whole: true }, empty]);
  const deck = documents.find((doc) => doc.slug === 'e-slides');
  const whole = { left: 0, top: 0, width: 400, height: 200, whole: true };
  assert.deepEqual(deck.pages, [whole, whole], 'an empty slide of a set stays a slide');
  // An entry that leads down a page says how far; one to its first lines leads to the page.
  assert.deepEqual(
    [text, low, high].map((doc) => doc.outline[0].y),
    [undefined, 250, undefined],
  );
  for (const doc of documents) for (const url of doc.needs) assert.ok(files.has(url), url);
});

test('what the first page needs from far behind the front of a PDF is found while the site is built', async (t) => {
  const { root, write, read } = fixture(t);
  // Without qpdf, which would lay the file out anew and leave nothing far behind.
  const saved = process.env.PATH;
  t.after(() => {
    process.env.PATH = saved;
  });
  process.env.PATH = root;
  write('a-short.pdf', pdf());
  // A long bookmark lies between the page and its drawing, which the table at the end follows.
  const long = pdf({ chapter: 'x'.repeat(9 * piece), drawing: '40 100 120 200 re f' });
  write('b-long.pdf', long);
  const { documents } = await read();
  assert.equal(documents[0].pdf.early, '');
  const [[begin, end], ...others] = readParts(documents[1].pdf.early);
  assert.deepEqual(others, []);
  assert.equal(begin % piece, 0);
  assert.ok(begin <= long.indexOf('\n9 0 obj') && end - begin <= 2 * piece);
  assert.equal(end, long.length);
});

test('black becomes the ink of the site, and at night white becomes the night', () => {
  const day = siteInk(false, '#203b58', '#ffffff');
  assert.equal(day.change('#000000'), '#203b58');
  assert.equal(day.change('#ffffff'), '#ffffff');
  assert.equal(day.change('#f0c000'), '#f0c058');
  const night = siteInk(true, '#dceafa', '#111e33');
  assert.equal(night.change('#000000'), '#dceafa');
  assert.equal(night.change('#ffffff'), '#111e33');
  const [red, green, blue] = [1, 3, 5].map((at) =>
    parseInt(night.change('#a00000').slice(at, at + 2), 16),
  );
  assert.ok(red > green && red > blue, 'a red stays red');
  for (const ink of [day, night]) {
    assert.equal(ink.origin(ink.change('#2040a0')), '#2040a0');
    assert.equal(ink.change('rgba(0, 0, 0, 0.5)'), 'rgba(0, 0, 0, 0.5)');
    assert.equal(ink.origin('#123456'), '#123456');
  }
});

test('night previews allow at least 70% paper and at most 5% strong colour', async (t) => {
  const { write, read } = fixture(t);
  for (const [name, black, red] of [
    ['limit', 100, 20],
    ['dark', 124, 0],
    ['colour', 0, 24],
  ])
    write(
      name + '.pdf',
      pdf({ wide: true, drawing: `0 0 ${black} 200 re f 1 0 0 rg 200 0 ${red} 200 re f` }),
    );
  for (const { slug, preview } of (await read()).documents)
    assert.equal(preview.ink, slug === 'limit', slug);
});

test('a preview trims only blank paper and judges the colours in the crop', async (t) => {
  const { write, read } = fixture(t);
  const title = '50 190 100 10 re f';
  write('paper.pdf', pdf({ drawing: title }));
  write('late.pdf', pdf({ drawing: '50 0 100 10 re f' }));
  write('edge.pdf', pdf({ drawing: '0 0 1 rg 0 0 1 400 re f 0 g 50 290 100 10 re f' }));
  write('cover.pdf', pdf({ drawing: '0 0 1 rg 0 0 200 400 re f 0 g 50 290 100 10 re f' }));
  write('colour.pdf', pdf({ drawing: title + ' 1 0 0 rg 0 130 200 40 re f' }));
  const { documents, files } = await read();
  const rows = { paper: 140, late: 850, edge: 700, cover: 700, colour: 140 };
  for (const { slug, preview } of documents) {
    const url = preview.webp.split(', ')[1].split(' ')[0];
    const column = await sharp(files.get(url).file)
      .extract({ left: 700, top: 0, width: 1, height: 920 })
      .removeAlpha()
      .raw()
      .toBuffer();
    const first = column.findIndex(
      (_, i) => i % 3 === 0 && Math.max(column[i], column[i + 1], column[i + 2]) < 100,
    );
    assert.equal(first / 3, rows[slug], slug);
    assert.equal(preview.ink, !['colour', 'cover'].includes(slug), slug);
  }
});

test('unreadable and password-protected files have distinct errors and leave no result', async (t) => {
  const { write, read, cache } = fixture(t);
  write('bad.pdf', 'plain text');
  await assert.rejects(read(), /bad.pdf: .*有效的 PDF/);
  write('bad.pdf', pdf({ password: true }));
  await assert.rejects(read(), /bad.pdf: .*密码/);
  assert.deepEqual(fs.readdirSync(cache), []);
});

test('qpdf warnings, missing tools, failures, signatures and size limits choose the published bytes', async (t) => {
  const { root, write, read } = fixture(t);
  const saved = process.env.PATH;
  t.after(() => {
    process.env.PATH = saved;
  });
  process.env.PATH = root;
  const original = pdf();
  const input = write('example.pdf', original);
  const check = async (expected) => {
    const {
      documents: [doc],
      files,
    } = await read();
    const output = files.get(doc.pdf.url).file;
    assert.equal(doc.pdf.bytes, Buffer.byteLength(expected));
    assert.equal(fs.readFileSync(output, 'utf8'), expected);
    assert.equal(output === input, fs.readFileSync(input, 'utf8') === expected);
  };
  await check(original);
  const log = path.join(root, 'qpdf.log');
  const tool = path.join(root, 'qpdf');
  for (const [status, length, keep] of [
    [0, 4, true],
    [3, 5, true],
    [2, 6, false],
    [0, original.length, false],
  ]) {
    const data = original + '%' + status + ' ' + length + '\n';
    const suffix = '%'.repeat(length);
    write('example.pdf', data);
    fs.writeFileSync(
      tool,
      `#!/bin/sh
echo "$1 $2 $3 $4 $5" >> "${log}"
/bin/cp "$6" "$7"
printf '%s' '${suffix}' >> "$7"
exit ${status}
`,
      { mode: 0o755 },
    );
    await check(keep ? data + suffix : data);
    await check(keep ? data + suffix : data);
  }
  const signed = original.padEnd(65533, ' ') + '/ByteRange [0 1 2 3]';
  write('example.pdf', signed);
  await check(signed);
  assert.deepEqual(
    fs.readFileSync(log, 'utf8').trim().split('\n'),
    Array(4).fill(
      '--linearize --object-streams=generate --recompress-flate --compression-level=9 --deterministic-id',
    ),
  );
});

test('the server watches the whole folder but serves only the current documents and their pictures', async (t) => {
  const { root, docs, write, cache } = fixture(t);
  const plugin = documentsPlugin({ sourceRoot: root });
  plugin.configResolved({ root, publicDir: publicRoot, cacheDir: cache });
  const watcher = new EventEmitter();
  watcher.add = (file) => assert.equal(file, docs);
  const invalidated = [];
  const listing = '\0virtual:documents';
  const titles = listing + '/titles';
  const map = new Map([listing, titles, 'other'].map((id) => [id, id]));
  let serve;
  plugin.configureServer({
    watcher,
    moduleGraph: { idToModuleMap: map, invalidateModule: (id) => invalidated.push(id) },
    middlewares: {
      use: (handler) => {
        serve = handler;
      },
    },
    ws: { send: (event) => assert.equal(event.type, 'full-reload') },
  });
  const load = async (id, environment = 'ssr') => {
    const code = await plugin.load.call(
      { environment: { name: environment }, addWatchFile() {} },
      id,
    );
    return JSON.parse(code.slice('export default '.length, -1));
  };
  const get = async (url) => {
    const response = new PassThrough();
    const data = [];
    response.setHeader = (name, value) => {
      response[name] = value;
    };
    response.on('data', (chunk) => data.push(chunk));
    await serve({ url, method: 'GET' }, response, (error) => {
      if (error) throw error;
    });
    return { type: response['Content-Type'], bytes: Buffer.concat(data).length };
  };
  assert.deepEqual(await load(listing), []);
  const file = write('a.pdf', pdf());
  write('a.md', 'Private body marker');
  watcher.emit('add', file);
  assert.deepEqual(invalidated, [listing, titles]);
  assert.deepEqual(await load(titles, 'client'), [['a', 'a']]);
  assert.ok(!fs.existsSync(cache));
  await assert.rejects(load(listing, 'client'), /服务端/);
  const [doc] = await load(listing);
  assert.deepEqual(await get(doc.pdf.url + '?v=1'), {
    type: 'application/pdf',
    bytes: doc.pdf.bytes,
  });
  assert.equal((await get(doc.preview.src)).type, 'image/webp');
  assert.equal((await get('/other.pdf')).bytes, 0);
  const md = write('a.md', front('locked: true'));
  watcher.emit('change', md);
  await assert.rejects(get(doc.pdf.url), /locked/);
  await assert.rejects(load(titles, 'client'), /locked/);
  write('a.md', front('draft: true'));
  watcher.emit('change', md);
  assert.equal((await get(doc.pdf.url)).bytes, 0);
  assert.deepEqual(await load(listing), []);
  fs.unlinkSync(md);
  watcher.emit('unlink', md);
  assert.equal((await load(listing)).length, 1);
});

test('the verifier checks citations, the exact intro, previews, PDF links and the reading page', async (t) => {
  const { write, read, root } = fixture(t);
  write('papers/a.pdf', pdf());
  write('papers/a.md', front('authors: Ada\ndoi: 10.1234/abc', 'Hello.'));
  const {
    documents: [doc],
    files,
  } = await read();
  for (const [url, { file }] of files) {
    const target = path.join(root, url);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(file, target);
  }
  const head = documentHead(doc, { url: doc.share.image }, { siteUrl: published.docs });
  const font =
    "<style>@font-face{font-family:'Noto Sans SC';src:url('/fonts/words/a.woff2') format('woff2');unicode-range:U+4e2d}</style>";
  const meta =
    `<title>${head.title}</title><link rel="canonical" href="${head.canonical}">` +
    `<meta property="og:url" content="${head.canonical}"><meta property="og:title" content="${head.title}">` +
    `<meta name="twitter:title" content="${head.title}"><meta property="og:image" content="${head.image}">` +
    `<meta name="twitter:image" content="${head.image}"><meta name="twitter:card" content="summary_large_image">${font}`;
  const reading = doc.share.path + 'read/';
  const link = `<a class="button button-primary" href="${reading}">Read</a>`;
  const file = `<a href="${doc.pdf.url}" data-astro-reload data-astro-prefetch="false">Open</a>`;
  const outline = (path) =>
    doc.outline
      .flatMap((item) => [item, ...item.items])
      .map(
        ({ title, page }) =>
          `<a class="doc-outline-link" href="${path}#page=${page}"><span>${title}</span><span>${page}</span></a>`,
      )
      .join('');
  const html =
    `<head>${meta}${head.citations.map(([name, value]) => `<meta name="${name}" content="${value}">`).join('')}</head>` +
    `<body><h1 class="article-title">a</h1>${link}${file}${outline(reading)}<div class="doc-words">${doc.html}</div><picture><source srcset="${doc.preview.avif}"><img srcset="${doc.preview.webp}"></picture></body>`;
  const readHtml =
    `<head>${meta}</head><body><h1 class="article-title"><a href="${doc.share.path}">a</a></h1>` +
    `<nav aria-label="Contents">${outline('')}</nav>${file}` +
    `<div class="pdf-pages" data-pdf="${doc.pdf.url}" data-bytes="${doc.pdf.bytes}" data-text="${doc.pdf.text}">` +
    doc.pages
      .map(
        ({ left, top, width, height }, index) =>
          `<div id="page=${index + 1}" data-box="${[left, top, width, height].join(' ')}"></div>`,
      )
      .join('') +
    '</div></body>';
  const readFile = path.join(root, doc.slug, 'read/index.html');
  fs.mkdirSync(path.dirname(readFile), { recursive: true });
  const writeRead = (markup) => fs.writeFileSync(readFile, markup);
  writeRead(readHtml);
  const verify = (markup = html) => checkDocumentPage(doc, root, link, markup, head.ld);
  verify();
  checkDocumentLinks(html, 'a');
  for (const marker of [' data-astro-reload', ' data-astro-prefetch="false"'])
    assert.throws(() =>
      checkDocumentLinks(file.replace(marker, '').replace('.pdf', '.pdf#page=1'), 'a'),
    );
  assert.throws(() => checkDocumentLinks('<astro-island>', 'a'));
  assert.throws(() => verify(html.replace('citation_title', 'title')));
  assert.throws(() => verify(html.replace('Hello.', 'Changed.')));
  for (const broken of [
    readHtml.replace(`data-pdf="${doc.pdf.url}"`, 'data-pdf="/other.pdf"'),
    readHtml.replace(`data-bytes="${doc.pdf.bytes}"`, 'data-bytes="1"'),
    readHtml.replace('<span>Two</span>', '<span>Wrong</span>'),
    readHtml.replace('id="page=2"', 'id="page=3"'),
    readHtml.replace(/ data-box="[^"]*"/, ''),
    readHtml.replace(
      `rel="canonical" href="${head.canonical}"`,
      `rel="canonical" href="${head.canonical}read/"`,
    ),
    readHtml.replace(
      `property="og:url" content="${head.canonical}"`,
      `property="og:url" content="${head.canonical}read/"`,
    ),
    readHtml.replace(`<title>${head.title}</title>`, '<title>Other</title>'),
    readHtml.replace(
      `property="og:image" content="${head.image}"`,
      'property="og:image" content="https://docs.nymphilia.com/images/share/other.jpg"',
    ),
    readHtml.replace('</head>', '<script type="application/ld+json">{}</script></head>'),
    readHtml.replace('</head>', '<meta name="citation_title" content="a"></head>'),
    readHtml.replace(font, ''),
  ]) {
    writeRead(broken);
    assert.throws(() => verify(), broken.slice(0, 80));
  }
  fs.unlinkSync(readFile);
  assert.throws(() => verify(), /Missing reading page/);
  writeRead(readHtml);
  fs.unlinkSync(path.join(root, doc.preview.src));
  assert.throws(() => verify());
});

test('Astro publishes only the listed PDFs with their reading pages, previews, fonts and cards', async (t) => {
  const { root, docs, write, catalog } = fixture(t);
  const web = path.join(root, 'web');
  for (const name of [
    'scripts',
    'sites/docs',
    'src',
    'package.json',
    'tsconfig.json',
    'public/fonts/words',
    'public/images',
    'public/favicon.svg',
    'public/apple-touch-icon.png',
    'public/sw.js',
    'public/offline.html',
  ])
    fs.cpSync(path.join(webRoot, name), path.join(web, name), {
      recursive: true,
      filter: (file) => !['node_modules', '.astro'].includes(path.basename(file)),
    });
  const build = () =>
    spawnSync(
      process.execPath,
      [
        path.join(webRoot, 'node_modules/astro/bin/astro.mjs'),
        'build',
        '--root',
        'sites/docs',
        '--silent',
      ],
      {
        cwd: web,
        encoding: 'utf8',
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
      },
    );
  const dist = path.join(web, 'dist/docs');
  const text = (file) => fs.readFileSync(path.join(dist, file), 'utf8');
  write('draft.pdf', 'SECRET DRAFT');
  write('draft.md', front('draft: true'));
  write('summaries/images/中文 100% ? #1.pdf', pdf({ chapter: '文章' }));
  write('summaries/images/中文 100% ? #1.md', front('title: Example\ndate: 2026-01-01'));
  write('papers/steps.pdf', pdf());
  write('papers/steps.zip', 'LATEX SOURCE');
  const other = write('summaries/other.pdf', pdf({ wide: true }));
  const time = new Date('2025-04-01T12:00:00Z');
  fs.utimesSync(other, time, time);
  const { articles } = catalog();
  const example = articles.find((doc) => doc.title === 'Example');
  const card = articleCard(example, 'docs', { publicRoot: path.join(web, 'public') });
  fs.mkdirSync(path.dirname(card.file), { recursive: true });
  fs.copyFileSync(siteCard({ site: 'docs', publicRoot }).file, card.file);
  // Give the odd-named document a small font for its Chinese bookmark so slices stay off.
  const wordsFile = path.join(web, 'src/config/words.json');
  const words = JSON.parse(fs.readFileSync(wordsFile, 'utf8'));
  const fontFile = fs.readdirSync(path.join(web, 'public/fonts/words'))[0];
  words['docs/' + example.slug] = [{ family: 'Noto Sans SC', file: fontFile, text: '文章' }];
  fs.writeFileSync(wordsFile, JSON.stringify(words, null, 2) + '\n');
  const check = spawnSync(process.execPath, ['scripts/share/cards.mjs', '--check'], {
    cwd: web,
    encoding: 'utf8',
  });
  assert.equal(check.status, 0, check.stderr);
  assert.match(check.stderr, /docs\/summaries\/other\./);
  const result = build();
  assert.equal(result.status, 0, result.stderr);
  const listing = text('index.html');
  const sitemap = text('sitemap.xml');
  const pages = [
    'index.html',
    '404.html',
    ...articles.flatMap(({ slug }) => [slug + '/index.html', slug + '/read/index.html']),
  ];
  const sheets = () =>
    fs.readdirSync(path.join(dist, 'assets')).filter((name) => name.startsWith('slices.'));
  assert.equal(sheets().length, 1);
  assert.equal(
    fs.readdirSync(dist).some((name) => name.startsWith('_article-')),
    false,
  );
  for (const page of pages) {
    assert.doesNotMatch(text(page), /\/assets\/slices\./);
    assert.equal(needsSlices(text(page), page, articles), false, page);
  }
  const exampleRead = text(path.join(example.slug, 'read/index.html'));
  assert.equal(needsSlices(exampleRead.replaceAll('/fonts/words/', '/x/'), '', articles), true);
  checkDocumentLinks(listing, 'index');
  assert.doesNotMatch(listing + sitemap, /draft/i);
  assert.doesNotMatch(sitemap, /\/read\/</);
  assert.ok(!fs.existsSync(path.join(dist, 'draft')));
  assert.doesNotMatch(text('.vite/manifest.json'), /react/i);
  const { documents: builtDocs } = await prepareDocuments(
    buildDocumentCatalog(docs, undefined, path.join(web, 'public')),
    path.join(root, 'built-cache'),
  );
  for (const doc of builtDocs) {
    const html = text(path.join(doc.slug, 'index.html'));
    const ld = JSON.parse(
      html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
    );
    assert.ok(listing.includes(`href="${doc.share.path}"`));
    assert.ok(listing.includes(`href="${doc.share.path}read/"`));
    checkDocumentLinks(html, doc.slug);
    checkDocumentPage(doc, dist, listing, html, ld);
    const image = doc.slug === example.slug ? card.url : doc.share.image;
    assert.ok(
      html.includes(`property="og:image" content="${published.docs.slice(0, -1) + image}"`),
    );
    assert.ok(fs.existsSync(path.join(dist, decodeURIComponent(image))));
    const target = path.join(dist, decodeURIComponent(doc.pdf.url));
    assert.ok(fs.statSync(target).size > 0);
    if (doc.section === 'summaries' && doc.slug !== example.slug)
      assert.equal(fs.statSync(target).mtimeMs, time.getTime());
  }
  assert.equal(text('papers/steps/steps.zip'), 'LATEX SOURCE');
  // Only the paper that brought its source leads to one.
  assert.equal(listing.match(/>\s*LaTeX\s*</g).length, 1);
  assert.equal(
    fs.readdirSync(path.join(dist, 'assets')).filter((name) => name.startsWith('first-page.'))
      .length,
    8,
  );
  write('summaries/other.md', '中文简介。');
  const chinese = build();
  assert.equal(chinese.status, 0, chinese.stderr);
  assert.equal(sheets().length, 1);
  for (const page of pages)
    assert.equal(text(page).split('/assets/' + sheets()[0]).length, 3, page);
  const clash = write('summaries/other/read.pdf', pdf());
  const clashed = build();
  assert.notEqual(clashed.status, 0);
  assert.match(clashed.stderr, /summaries\/other\/read\.pdf: .*summaries\/other\.pdf.*阅读页重复/);
  fs.unlinkSync(clash);
  write('locked.pdf', 'SECRET PDF');
  write('locked.md', front('locked: true'));
  const failed = build();
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /locked.md: .*公开/);
  assert.ok(!fs.existsSync(path.join(dist, 'locked')));
});
