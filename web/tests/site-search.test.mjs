import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadIndex } from '../src/search/load.ts';
import { loadText } from '../src/search/pdf.ts';
import {
  articlePages,
  documentPages,
  extraPages,
  searchPlugin,
} from '../scripts/content/search.mjs';
import { joinSearch } from '../scripts/search-index.mjs';
import { find, hrefOf } from '../src/search/find.ts';
import { marksIn, queryOf, readWords } from '../src/search/words.ts';
import { findInPages, firstMatch, pdfSpans } from '../sites/docs/search.ts';

const matches = (source, term) =>
  marksIn(source, queryOf(term)).map((span) => source.slice(...span));

test('a phrase comes first, then its distinct words, including Chinese and C++', () => {
  assert.deepEqual(matches('Fast code, then code runs fast', 'fast code'), ['Fast code']);
  assert.deepEqual(matches('Code runs fast', 'fast code'), ['Code', 'fast']);
  assert.deepEqual(matches('C and C++ use memory', 'memory a C++ C++ —'), ['C++', 'memory']);
  assert.deepEqual(matches('again AI 新AI SystemVerilog', 'ai'), ['AI', 'AI']);
  assert.deepEqual(matches('again', 'ai'), ['ai']);
  assert.deepEqual(matches('SystemVerilog verilog', 'verilog'), ['Verilog', 'verilog']);
  assert.deepEqual(matches('ＣＰＵ  性\n能', 'CPU性能'), ['ＣＰＵ  性\n能']);
  assert.deepEqual(matches('Amdahl’s Law — speed', "amdahl's law - speed"), [
    'Amdahl’s Law — speed',
  ]);
  assert.deepEqual(matches('性能和数据 CPU', 'CPU数据性能'), ['性能', '数据', 'CPU']);
  assert.deepEqual(matches('Learn to program', 'C program'), ['program']);
  assert.equal(queryOf('a CPU a').words.length, 1);
  assert.equal(queryOf('GPU gpu').words.length, 0);
  assert.equal(queryOf('a b').words.length, 2);
  assert.equal(queryOf('  '), undefined);
});

test('a hyphen between two words is as good as a space, and a name in capitals needs neither', () => {
  for (const term of ['RISC-V', 'risc v', 'RISC – V', 'riscv'])
    for (const text of ['RISC-V', 'RISC V', 'RISC‑V'])
      assert.deepEqual(matches('The ' + text + ' cores', term), [text], term);
  assert.deepEqual(matches('A single-cycle CPU', 'single cycle'), ['single-cycle']);
  assert.deepEqual(matches('A single cycle', 'single-cycle'), ['single cycle']);
  assert.deepEqual(matches('a-long way along', 'along'), ['along']);
  assert.deepEqual(matches('-O3 and O3', '-O3'), ['-O3']);
  assert.deepEqual(matches('x-1, x1', 'x - 1'), ['x-1']);
});

const entry = (title, extra = {}) => ({ title, path: '/' + title + '/', ...extra });
const search = (index, term, site = 'home') => find(index, new Map(), term, site);

test('pages keep catalog order within each fit, groups follow best fit, home site then site order', () => {
  const blog = [
    entry('Code', { text: 'Try the GPU cache' }),
    entry('GPU', { section: 'Cache' }),
    entry('Other', { tags: ['GPU cache'] }),
    entry('A GPU cache'),
    entry('GPU cache design'),
    entry('First', { about: 'New GPU cache' }),
    entry('Second', { section: 'GPU cache' }),
  ];
  const wiki = [entry('GPU cache study')];
  const docs = [entry('A GPU cache')];
  const home = [entry('GPU cache')];
  const groups = search({ home, docs, blog, wiki }, 'GPU cache', 'wiki');
  assert.deepEqual(
    groups.map((group) => group.label),
    ['Wiki', 'Blog', 'Pages', 'Docs'],
  );
  assert.deepEqual(
    groups[1].results.map((result) => result.fit),
    [0, 1, 2, 3, 3, 4, 5],
  );
  assert.deepEqual(
    groups[1].results.map((result) => result.page.title),
    ['GPU cache design', 'A GPU cache', 'Other', 'First', 'Second', 'Code', 'GPU'],
  );
  assert.equal(search({ blog, docs }, 'GPU cache', 'docs')[0].label, 'Blog');
});

test('inside matches are offered only when there are no full matches anywhere', () => {
  const wiki = [entry('Again')];
  assert.equal(search({ wiki }, 'ai')[0].results[0].fit, 6);
  assert.deepEqual(
    search({ wiki, blog: [entry('Life', { text: 'AI' })] }, 'ai').map((g) => g.label),
    ['Blog'],
  );
  assert.equal(search({ blog: [entry('SystemVerilog')] }, 'verilog')[0].results[0].fit, 1);
});

const book = (term, headings = [], texts = [], title = 'Book') => {
  const page = entry(title, { pdf: { headings, text: '/text.json' } });
  return find({ docs: [page] }, new Map([['/text.json', texts.map(readWords)]]), term, 'docs')[0]
    ?.results[0];
};

test('one PDF opens at the best bookmark, then a numbered section, then the most mentions', () => {
  const headings = [
    [1, 3, 'First'],
    [2, 4, 'A CPU'],
    [2, 5, 'CPU speed'],
    [1, 6, 'The CPU'],
  ];
  assert.equal(book('CPU', headings).number, 6);
  assert.equal(book('CPU', headings.slice(0, 3)).number, 5);
  assert.equal(book('CPU', headings.slice(0, 2)).number, 4);
  const pages = ['1.2 DMA DMA DMA DMA', 'DMA', 'DMA', 'DMA DMA', 'DMA DMA', '6.3.2 DMA'];
  assert.equal(book('DMA', headings, pages).number, 6);
  assert.equal(book('DMA', headings, pages.slice(0, 5)).number, 4);
  assert.equal(book('DMA', headings, pages.slice(0, 2)).number, 1);
});

test('a PDF that is called by its name opens at its own page, by other words at the passage', () => {
  const headings = [[1, 2, 'Data paths']];
  const pages = ['Fast data paths', 'Data paths'];
  for (const [term, fit] of [
    ['data', 0],
    ['paths', 1],
    ['paths data', 5],
  ]) {
    const { number, ...found } = book(term, headings, pages, 'Data and paths');
    assert.deepEqual([term, number, found.fit], [term, undefined, fit]);
  }
  assert.equal(book('data fast', headings, pages, 'Data and paths').number, 1);
  const tagged = entry('Book', { tags: ['Paths'], pdf: { headings, text: '/text.json' } });
  assert.equal(search({ docs: [tagged] }, 'paths')[0].results[0].number, 2);
});

test('words may share a page or a heading with its chapter, but not two pages', () => {
  assert.equal(book('cache miss', [], ['cache', 'miss']), undefined);
  assert.equal(book('cache miss', [], ['cache', 'miss', 'miss in cache']).number, 3);
  assert.equal(book('cache miss', [], ['miss'], 'Cache').number, 1);
  assert.equal(
    book('cache miss', [
      [1, 2, 'Cache'],
      [2, 3, 'Hit'],
      [2, 4, 'Miss'],
    ]).number,
    4,
  );
  assert.equal(
    book('cache miss', [
      [1, 2, 'Cache'],
      [1, 3, 'Miss'],
    ]),
    undefined,
  );
});

test('the finder counts the same words as the page and starts at a full match near the requested page', () => {
  const pages = ['again AI', 'again', 'AI'].map(readWords);
  const { matches } = findInPages(pages, 'ai');
  assert.equal(matches.length, 4);
  assert.equal(firstMatch(matches, 1), 1);
  assert.equal(firstMatch(matches, 2), 3);
  assert.equal(firstMatch(matches, 4), 1);
  const text = ['cache', 'miss', 'miss at the cache'].map(readWords);
  const result = findInPages(text, 'cache miss');
  assert.deepEqual(
    result.matches.map((m) => m.hit),
    ['miss', 'cache'],
  );
  assert.deepEqual(pdfSpans(text[2], queryOf('cache miss'), true), [
    [0, 4],
    [12, 17],
  ]);
  assert.equal(findInPages([...text, readWords('cache miss')], 'cache miss').matches.length, 1);
});

test('links set find only on public articles and numbered PDF pages', () => {
  const blog = { site: 'blog', page: entry('cpu') };
  assert.equal(hrefOf(blog, 'C++', 'blog'), '/cpu/?find=C%2B%2B');
  assert.equal(
    hrefOf({ ...blog, site: 'wiki' }, 'CPU', 'blog'),
    'https://wiki.nymphilia.com/cpu/?find=CPU',
  );
  assert.equal(hrefOf({ ...blog, page: entry('cpu', { locked: true }) }, 'CPU', 'blog'), '/cpu/');
  assert.equal(hrefOf(book('DMA', [], ['DMA']), 'DMA', 'docs'), '/Book/read/?find=DMA#page=1');
  assert.equal(hrefOf(book('Book'), 'Book', 'docs'), '/Book/');
  assert.equal(hrefOf({ ...blog, site: 'home' }, 'CPU', 'wiki'), 'https://nymphilia.com/cpu/');
});

test('a locked entry names only its public fields, an unlisted entry is absent', () => {
  const item = {
    slug: 'part/a b',
    title: 'Words',
    date: '2026-06-01T12:34:00Z',
    section: 'learn',
    tags: ['secret'],
    description: 'summary',
    author: 'writer',
    level: 'one',
    searchText: 'body',
    headings: ['secret'],
  };
  const articles = [
    { ...item, locked: true },
    { ...item, unlisted: true, locked: true },
    { ...item, slug: 'next' },
  ];
  const pages = articlePages({ collection: 'blog', readCatalog: () => ({ articles }) });
  assert.deepEqual(pages, [
    { title: 'Words', date: '2026-06-01', section: 'Learning', path: '/part/a%20b/', locked: true },
    {
      title: 'Words',
      date: '2026-06-01',
      section: 'Learning',
      path: '/next/',
      about: 'summary',
      tags: ['secret'],
      text: 'body',
    },
  ]);
});

test('a paper keeps its byline and description, other introductions do not repeat their summary', () => {
  const pdf = { text: '/text.json' };
  const headings = [[1, 2, 'Start']];
  const doc = {
    title: 'Work',
    slug: 'doc',
    date: '2026-01-02',
    html: '<p>Text &amp; words</p>',
    authors: ['A', 'B'],
    venue: 'C',
    description: 'Summary',
    tags: [],
    pdf,
    headings,
  };
  const [paper, other] = documentPages([
    { ...doc, section: 'papers' },
    { ...doc, section: 'summaries' },
  ]);
  assert.deepEqual(paper, {
    title: 'Work',
    path: '/doc/',
    date: doc.date,
    section: 'Papers',
    about: 'A, B · C',
    text: 'Summary Text & words',
    pdf: { ...pdf, headings },
  });
  assert.equal(other.about, 'Summary');
  assert.equal(other.text, 'Text & words');
});

test('joining twice keeps only each site’s own pages and the visible words of main', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'search-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = (site) => path.join(root, site, 'search.json');
  for (const route of extraPages) {
    await mkdir(path.join(root, route));
    await writeFile(
      path.join(root, route, 'index.html'),
      '<title>Land &amp; Sea · Alicia</title><meta name="description" content="Sky &amp; sea"><main><button>Skip</button><script>skip</script><style>skip</style><template>skip</template><svg>skip</svg><p>Hello</p><p>there</p></main>Footer',
    );
  }
  const sides = ['blog', 'wiki', 'docs'];
  for (const site of sides) {
    await mkdir(path.join(root, site));
    await writeFile(file(site), JSON.stringify({ home: ['old'], [site]: [entry(site)] }));
  }
  await joinSearch(root);
  const original = await readFile(file(''), 'utf8');
  const index = JSON.parse(original);
  assert.deepEqual(index.home[0], {
    path: '/about/',
    title: 'Land & Sea',
    about: 'Sky & sea',
    text: 'Hello there',
  });
  assert.equal(index.home.length, 4);
  await joinSearch(root);
  for (const site of [...sides, '']) assert.equal(await readFile(file(site), 'utf8'), original);
  await writeFile(file('wiki'), '{}');
  await assert.rejects(joinSearch(root), /Missing wiki/);
});

test('Lately takes the newest five across collections, leaving the home pages out', () => {
  const dated = (day) => entry(day, { date: '2026-01-0' + day });
  const [group] = search(
    {
      blog: [dated('1'), dated('4')],
      wiki: [dated('5'), dated('3')],
      docs: [dated('6'), dated('2')],
      home: [dated('7')],
    },
    '',
  );
  assert.equal(group.label, 'Lately');
  assert.deepEqual(
    group.results.map((result) => result.page.title),
    ['6', '5', '4', '3', '2'],
  );
});

test('the dev server and the client build use the current catalog', async () => {
  let docs = [];
  const plugin = searchPlugin(async () => ({ docs }));
  let serve;
  plugin.configureServer({
    middlewares: {
      use: (handler) => {
        serve = handler;
      },
    },
  });
  const request = async () => {
    let data;
    await serve(
      { method: 'GET', url: '/search.json' },
      {
        setHeader() {},
        end(body) {
          data = JSON.parse(body);
        },
      },
      assert.fail,
    );
    return data;
  };
  assert.deepEqual(await request(), { docs: [] });
  docs = [entry('New')];
  assert.deepEqual(await request(), { docs });
  await plugin.generateBundle.call({
    emitFile(file) {
      assert.equal(file.fileName, 'search.json');
      assert.deepEqual(JSON.parse(file.source), { docs });
    },
  });
});

test('failed requests retry and concurrent searches share the index and each PDF', async (t) => {
  const asked = [];
  let offline = true;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    asked.push(String(url));
    assert.equal(options, undefined, 'without credentials it opens another connection');
    if (offline) return new Response('', { status: 503 });
    return Response.json(url === '/search.json' ? { blog: [] } : ['Page']);
  });
  await assert.rejects(loadIndex());
  await assert.rejects(loadText('/book.json'));
  offline = false;
  const [index, again, book, copy] = await Promise.all([
    loadIndex(),
    loadIndex(),
    loadText('/book.json'),
    loadText('/book.json'),
  ]);
  assert.equal(index, again);
  assert.equal(book, copy);
  assert.equal((await loadText('/book.json'))[0].source, 'Page');
  assert.deepEqual(
    asked,
    Array(2).fill(['/search.json', 'https://docs.nymphilia.com/book.json']).flat(),
  );
});
