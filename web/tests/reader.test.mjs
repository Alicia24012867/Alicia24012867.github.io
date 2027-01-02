import test from 'node:test';
import assert from 'node:assert/strict';
import { siteInk } from '../sites/docs/ink.ts';
import { address, height } from '../sites/docs/places.ts';
import { placeOn, Sheets } from '../sites/docs/sheets.ts';
import { piece, ranges, readParts } from '../sites/docs/ranges.ts';

test('daylight cools grey paper without reducing the contrast of grey type', () => {
  const day = siteInk(false, '#293b52', '#ffffff');
  const rgb = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const light = (values) => {
    const [r, g, b] = values.map((value) => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (let value = 0; value <= 255; value++) {
    const grey = '#' + value.toString(16).padStart(2, '0').repeat(3);
    const before = light(rgb('#293b52').map((ink) => Math.max(ink, value)));
    const after = light(rgb(day.change(grey)));
    assert.ok(after <= before && before - after < 0.004, grey);
  }
  for (const colour of ['#f3f3f3', '#f4f3f2', '#ababab']) {
    const [r, g, b] = rgb(day.change(colour));
    assert.ok(r < g && g < b && b - r <= 8);
  }
  for (const colour of ['#ffffff', '#d3ac76', '#e7eef5', '#587199'])
    assert.equal(day.change(colour), colour);
});

test('a broken escape or a point outside the trimmed page cannot derail a jump', () => {
  assert.equal(address('#50%', 70), undefined);
  assert.equal(address('#page=3%20more', 70), undefined);
  assert.deepEqual(address('#page%3D3%26y%3D300', 70), { page: 3, y: 300 });
  assert.equal(address('#page=0', 70).page, 1);
  assert.equal(address('#page=999', 70).page, 70);
  const box = { top: 100, height: 400 };
  const sheet = { number: 3, box, element: {} };
  assert.equal(placeOn(sheet, address('#page=3&y=99999', 70).y), sheet.element);
  const view = { rotation: 90, convertToViewportPoint: (x, y) => [y, x] };
  assert.equal(height(view, 'XYZ', [240, 20], box), 240);
  assert.equal(height(view, 'XYZ', [null, 20], box), undefined);
  assert.equal(height(view, 'FitH', [240], box), undefined);
  assert.equal(height(view, 'FitR', [510, 10, 520, 20], box), undefined);
});

const etag = '"1"';
const headers = new Headers({ 'accept-ranges': 'bytes', etag });
/** Each byte of a file that it answers with tells the piece that it is from. */
const part = ([, begin, end], length, tag = etag) =>
  new Response(
    Uint8Array.from({ length: end - begin + 1 }, (_, at) => Math.floor((+begin + at) / piece)),
    { status: 206, headers: { 'content-range': `bytes ${begin}-${end}/${length}`, etag: tag } },
  );
const asked = (options) => /^bytes=(\d+)-(\d+)$/.exec(options.headers.Range);

test('the parts for the first page are fetched at once, and each place far ahead when it is asked for', async (t) => {
  const length = 40 * piece + 99;
  const calls = [];
  const received = [];
  let read = 0;
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    calls.push([options.headers.Range, options.cache]);
    return part(asked(options), length);
  });
  const early = readParts(`${20 * piece}-${23 * piece} ${40 * piece}-${length}`);
  const { signal } = new AbortController();
  const attach = ranges('file.pdf', length, early, headers, signal, () => read);
  await new Promise((resolve) => setTimeout(resolve, 70));
  const ahead = [
    [`bytes=${20 * piece}-${23 * piece - 1}`, 'no-store'],
    [`bytes=${40 * piece}-${length - 1}`, 'no-store'],
  ];
  assert.deepEqual(calls, ahead);
  const source = {
    onDataRange: (begin, data) => received.push([begin / piece, data.length, data[0], data.at(-1)]),
  };
  attach(source);
  const ask = (begin, end) => source.requestDataRange(begin * piece, end * piece);
  await source.requestDataRange(40 * piece, length);
  await ask(21, 22);
  assert.deepEqual(received.splice(0), [
    [40, 99, 40, 40],
    [21, piece, 21, 21],
  ]);
  assert.deepEqual(calls.splice(0), ahead);
  read = 3 * piece;
  // What is near the stream, or long, comes as soon with that.
  await ask(4, 5);
  await ask(12, 17);
  assert.deepEqual(calls, []);
  await ask(12, 13);
  assert.deepEqual(received, [[12, piece, 12, 12]]);
  assert.equal(calls.length, 1);
  // And what it has brought meanwhile is not handed over twice.
  read = 23 * piece;
  await ask(22, 23);
  assert.equal(received.length, 1);
});

test('a kept file needs no range, and a changed or ignored range never reaches PDF.js', async (t) => {
  const length = 12 * piece;
  const last = [length - piece, length];
  const called = t.mock.method(globalThis, 'fetch', async () => new Response('ignored'));
  const source = { onDataRange: assert.fail };
  const request = async (read, early, from = headers) => {
    called.mock.resetCalls();
    const { signal } = new AbortController();
    ranges('file.pdf', length, early, from, signal, () => read)(source);
    await source.requestDataRange(...last);
    return called.mock.callCount();
  };
  assert.equal(await request(length, [last]), 0);
  assert.equal(await request(0, [last], new Headers({ etag })), 0);
  assert.equal(await request(0, [last]), 1);
  assert.equal(await request(0, []), 1);
  called.mock.mockImplementation(async (_, options) => part(asked(options), length, '"2"'));
  assert.equal(await request(0, [last]), 1);
});

import { readDocPlaces, writeDocPlace } from '../sites/docs/progress.ts';
import { matchesIn, readWords, wanted } from '../src/search/words.ts';
import { findInPages, normalizePdfText, stepMatchIndex } from '../sites/docs/search.ts';

test('pictures precede text, and a failed getPage never marks a page as drawn', async (t) => {
  let watch;
  const events = [];
  const globals = {
    devicePixelRatio: 1,
    visualViewport: null,
    innerHeight: 800,
    window: { setTimeout },
    matchMedia: () => ({ matches: false }),
    document: { createElement: () => ({ dataset: {} }) },
    IntersectionObserver: class {
      constructor(callback) {
        watch = callback;
      }
      observe() {}
      disconnect() {}
    },
  };
  Object.assign(globalThis, globals);
  t.after(() => {
    for (const key of Object.keys(globals)) delete globalThis[key];
  });
  const sheets = [1, 2].map((number) => ({
    number,
    box: { left: 0, top: 0, width: 400 },
    whole: true,
    element: {
      clientWidth: 400,
      clientHeight: 400,
      querySelector: () => null,
      getBoundingClientRect: () => ({ top: (number - 1) * 400, bottom: number * 400 }),
      prepend: () => events.push(number),
    },
  }));
  const page = { getViewport: () => ({}), render: () => ({ promise: Promise.resolve() }) };
  const pdf = { getPage: async () => page };
  const failure = Promise.withResolvers();
  const text = Promise.withResolvers();
  const view = new Sheets(
    sheets,
    pdf,
    {},
    () => {},
    () => {},
    failure.resolve,
  );
  t.after(() => view.close());
  view.words = async (sheet) => {
    events.push('text');
    sheet.written = true;
    text.resolve();
  };
  watch(sheets.map(({ element }) => ({ target: element, isIntersecting: true })));
  await text.promise;
  assert.deepEqual(events.slice(0, 3), [1, 2, 'text']);
  sheets[1].drawn = undefined;
  t.mock.method(console, 'error', () => {});
  pdf.getPage = async () => {
    throw new Error('offline');
  };
  await view.draw();
  await failure.promise;
  assert.equal(sheets[1].drawn, undefined);
  assert.ok(sheets[0].drawn);
});

test('cross-page PDF search normalizes wrapped CJK/Latin prose, steps safely, and respects limits', () => {
  assert.equal(
    normalizePdfText('单周期\n处理器与微\n体系结构\npipe-\nlined CPU\narchitecture'),
    '单周期处理器与微体系结构 pipelined CPU architecture',
  );
  assert.equal(stepMatchIndex(-1, 0, 1), -1);
  assert.equal(stepMatchIndex(-1, 1, -1), 0);
  assert.equal(stepMatchIndex(-1, 5, 1), 0);
  assert.equal(stepMatchIndex(-1, 5, -1), 4);
  assert.equal(stepMatchIndex(0, 5, -1), 4);
  assert.equal(stepMatchIndex(4, 5, 1), 0);

  const pages = [
    'Introduction to CPU pipelines and hazards.',
    'Amdahl Law limits speedup.',
    'A five-stage PIPELINE executes instructions in parallel; pipeline stalls hurt CPI.',
  ].map(readWords);
  assert.deepEqual(findInPages(pages, '   '), { matches: [], truncated: false });
  const result = findInPages(pages, 'pipeline');
  assert.equal(result.truncated, false);
  assert.equal(result.matches.length, 3);
  assert.deepEqual(
    result.matches.map((m) => [m.page, m.hit]),
    [
      [1, 'pipeline'],
      [3, 'PIPELINE'],
      [3, 'pipeline'],
    ],
  );
  const capped = findInPages(pages, 'pipeline', 2);
  assert.equal(capped.truncated, true);
  assert.equal(capped.matches.length, 2);
});

test('a PDF has what its readers type, however it spaces or writes it', () => {
  const found = (page, query) =>
    findInPages([readWords(page)], query).matches.map(({ hit }) => hit);
  for (const query of ['Amdahl定律', 'amdahl 定律', 'AMDAHL  定律'])
    assert.deepEqual(found('由 Amdahl 定律可知', query), ['Amdahl 定律'], query);
  assert.deepEqual(found('性能与评价（Performance）', '评价 (performance)'), [
    '评价（Performance）',
  ]);
  assert.deepEqual(found('S = 1 (1 − f ) + f /n', '(1-f)'), ['(1 − f )']);
  assert.deepEqual(found('Amdahl’s Law', "amdahl's law"), ['Amdahl’s Law']);
  // Formulas set the letters of a name apart; other words that meet are not one.
  assert.deepEqual(found('CPI：CP I = CP Ibase + 1', 'cpi'), ['CPI', 'CP I', 'CP I']);
  assert.deepEqual(found('a long way, SCP IP', 'along'), []);
  assert.deepEqual(found('a basic pipeline, SCP IP', 'cpi'), []);
  assert.deepEqual(found('1 0 1 0', '10'), []);
  for (const query of ['.*', '(', '[a-z]', '\\'])
    assert.deepEqual(found('a (b', query), query === '(' ? ['('] : [], query);
});

test('a match in the index is the same one in the words over the page', () => {
  const over = '1.3 Amdahl \n定律：改\n进一\npart of a pipe-\nlined CPU\n  Amdahl定律 pipelined';
  const index = normalizePdfText(over);
  for (const [query, expected] of [
    ['amdahl定律', ['Amdahl \n定律', 'Amdahl定律']],
    ['pipelined', ['pipe-\nlined', 'pipelined']],
    ['改进', ['改\n进']],
    ['cpu amdahl', ['CPU\n  Amdahl']],
  ]) {
    const [words, same] = [over, index].map((source) =>
      matchesIn(readWords(source), wanted(query)).map(([from, to]) => source.slice(from, to)),
    );
    assert.deepEqual(words, expected);
    assert.equal(same.length, expected.length, query);
  }
});

test('little stands before a match, so that a narrow list shows it', () => {
  const before = (page, query) => findInPages([readWords(page)], query).matches[0].before;
  assert.equal(before('1 性能与评价（Performance） 4 1.3 Amdahl 定律', 'amdahl'), '…） 4 1.3 ');
  assert.equal(before('这是大概率事件的定量依据', '定量'), '…大概率事件的');
  assert.equal(before('at first', 'first'), 'at ');
});

test('PDF reading progress remembers mid-document page and zoom and clears at start or end', () => {
  const map = new Map();
  const store = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  writeDocPlace(store, '/summaries/co/read/', 24, 70, 1.25, 100);
  assert.deepEqual(readDocPlaces(store)['/summaries/co/read/'], {
    page: 24,
    zoom: 1.25,
    savedAt: 100,
  });
  // Finishing the last page clears the saved place.
  writeDocPlace(store, '/summaries/co/read/', 70, 70, 1.25, 200);
  assert.equal(readDocPlaces(store)['/summaries/co/read/'], undefined);
  // Returning to page 1 at 100% also clears it.
  writeDocPlace(store, '/summaries/co/read/', 5, 70, 1, 300);
  assert.equal(readDocPlaces(store)['/summaries/co/read/']?.page, 5);
  writeDocPlace(store, '/summaries/co/read/', 1, 70, 1, 400);
  assert.equal(readDocPlaces(store)['/summaries/co/read/'], undefined);
});
