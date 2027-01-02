import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { chinese, needsSlices } from '../scripts/slices.mjs';
import { markOf } from '../src/lines/draw.ts';
import { kai } from '../src/lines/kai.ts';

const entries = ['src/layouts/Page.astro'];
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const fontsCss = read('src/styles/fonts.css') + read('src/styles/slices.css');
const faces = [...fontsCss.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => ({
  family: body.match(/font-family:\s*'([^']+)'/)?.[1],
  style: body.match(/font-style:\s*([^;]+);/)?.[1],
  weight: body.match(/font-weight:\s*([^;]+);/)?.[1],
  display: body.match(/font-display:\s*([^;]+);/)?.[1],
  url: body.match(/url\('([^']+)'\)/)?.[1],
  range: body.match(/unicode-range:\s*([^;]+);/)?.[1],
}));

test('pages load their fonts from the site, never from a font service', () => {
  for (const entry of entries) {
    assert.doesNotMatch(read(entry), /fonts\.(googleapis|gstatic)\.com/, entry);
  }
  assert.doesNotMatch(fontsCss, /https?:/);
  // Every page shares the global stylesheet, which brings the fonts with it, but for the rules of
  // the Chinese slices: Page.astro loads them separately so they never hold up a page.
  assert.match(read('src/styles/global.css'), /^@import '\.\/fonts\.css';/);
  assert.doesNotMatch(read('src/styles/fonts.css'), /noto-(?:sans|serif)-sc\/\d/);
  assert.doesNotMatch(
    read('src/styles/slices.css'),
    /url\('(?!\/fonts\/noto-(?:sans|serif)-sc\/\d+\.woff2)/,
  );
});

test('each font slice has one face, one file, and swaps in once loaded', () => {
  assert.ok(faces.length > 100);
  const used = new Set();
  for (const face of faces) {
    assert.ok(face.url?.startsWith('/fonts/'), face.url);
    assert.ok(existsSync(new URL('../public' + face.url, import.meta.url)), face.url);
    assert.ok(!used.has(face.url), 'shared file ' + face.url);
    used.add(face.url);
    assert.equal(face.display, 'swap');
    assert.ok(face.range, face.url + ' has no character range');
    if (face.family === 'Noto Sans SC' || face.family === 'Noto Serif SC')
      assert.equal(face.weight, '400 700', face.url);
  }
  const files = readdirSync(new URL('../public/fonts', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.woff2') && !/^(?:fandol-kai|words)/.test(file))
    .map((file) => '/fonts/' + file.replaceAll('\\', '/'));
  assert.deepEqual(files.sort(), [...used].sort(), 'Every file in public/fonts is used once');
});

test('each Chinese slice sits beside its twin, in the order the browser needs', () => {
  const slices = faces.filter(({ url }) => /\/\d+\.woff2$/.test(url));
  assert.equal(slices.length, 194);
  let last = 0;
  for (let i = 0; i < slices.length; i += 2) {
    const sans = slices[i];
    const serif = slices[i + 1];
    assert.equal(sans.family, 'Noto Sans SC');
    assert.equal(serif.family, 'Noto Serif SC');
    assert.equal(sans.url.replace('sans', 'serif'), serif.url);
    assert.equal(sans.range, serif.range);
    const number = Number(sans.url.match(/\/(\d+)\.woff2$/)[1]);
    assert.ok(number > last);
    last = number;
  }
});

test('Playfair keeps its heavier italics for the stars alongside each regular slice', () => {
  const display = faces.filter(({ family }) => family === 'Playfair Display');
  assert.equal(display.length, 8);
  for (const slice of ['cyrillic', 'vietnamese', 'latin-ext', 'latin']) {
    const base = '/fonts/playfair-display-italic/' + slice;
    const light = display.find(({ url }) => url === base + '-400.woff2');
    const heavy = display.find(({ url }) => url === base + '.woff2');
    assert.equal(light.weight, '400');
    assert.equal(heavy.weight, '500 600');
    assert.equal(light.style, 'italic');
    assert.equal(heavy.style, 'italic');
    assert.equal(light.range, heavy.range);
  }
});

test('the Latin body faces leave the four curly quotes to their own face', () => {
  const codes = (face) =>
    face.range.split(',').flatMap((range) => {
      const [from, to = from] = range
        .trim()
        .slice(2)
        .split('-')
        .map((n) => parseInt(n, 16));
      return Array.from({ length: to - from + 1 }, (_, i) => from + i);
    });
  const quotes = faces.find(({ url }) => url.endsWith('/quotes.woff2'));
  assert.equal(quotes.family, 'Noto Sans SC');
  assert.deepEqual(codes(quotes), [0x2018, 0x2019, 0x201c, 0x201d]);
  const latin = faces.find(({ url }) => url === '/fonts/noto-sans-sc/latin.woff2');
  const excluded = codes(quotes);
  const expected = codes(latin).filter((code) => !excluded.includes(code));
  const body = faces.filter(({ family }) => family === 'Noto Sans SC Latin');
  assert.deepEqual(
    body.map((face) => face.weight),
    ['400', '500', '600', '700'],
  );
  for (const face of body) {
    assert.equal(face.url, `/fonts/noto-sans-sc/latin-${face.weight}.woff2`);
    assert.equal(face.style, 'normal');
    assert.deepEqual(codes(face), expected);
  }
});

test('the small fonts of titles and documents are all there, and none is left over', () => {
  const words = JSON.parse(read('src/config/words.json'));
  assert.deepEqual(
    words.titles.map(({ family }) => family),
    ['Noto Sans SC', 'Noto Serif SC'],
  );
  const named = Object.values(words).flat();
  for (const { family, text } of named) {
    assert.match(family, /^Noto (?:Sans|Serif) SC$/);
    // The quotes have a face of their own, which knows both their widths.
    assert.doesNotMatch(text, /[‘’“”\w]/);
  }
  const files = readdirSync(new URL('../public/fonts/words', import.meta.url));
  assert.deepEqual(files.sort(), [...new Set(named.map(({ file }) => file))].sort());
});

test('only characters missing from the small fonts of this page need slices', () => {
  const small =
    "<style>@font-face{src:url('/fonts/words/a.woff2');unicode-range:U+4e2d,U+6587}</style>";
  const english =
    '<head><title>中文</title></head><body><a title="中文">“Here” ↩</a><script>中文</script></body>';
  assert.equal(chinese('“文” ‘中’ ↩ 文'), '中文');
  assert.equal(needsSlices(english), false);
  assert.equal(needsSlices('<p>中&#x6587;</p>'), true);
  assert.equal(needsSlices(small + '<p>中&#x6587;</p>'), false);
  assert.equal(needsSlices(small + '<p>中文书</p>'), true);
  const docs = [{ title: '中文' }];
  assert.equal(needsSlices(english, 'index.html', docs), false);
  assert.equal(needsSlices(english, '404.html', docs), true);
  assert.equal(needsSlices(small + english, '404.html', docs), false);
});

test('the characters of a formula have their own faces', () => {
  const math = '<span class="katex"><span>Σ</span><span><span>中文</span></span></span>';
  assert.equal(needsSlices('<p>Here ' + math + '</p>'), false);
  assert.equal(needsSlices('<p>' + math + ' 中文</p>'), true);
});

test('the slices come before every other face, which win the characters they share', () => {
  const page = read('src/layouts/Page.astro');
  const at = ['href={slices}', 'href={globals}', '<Words of="titles"', '<slot name="head"'].map(
    (part) => page.indexOf(part),
  );
  assert.ok(at.every((place, i) => place > (at[i - 1] ?? 0)));
});

test('the script face of the Chinese lines has a small file for each, and none left over', () => {
  const folder = new URL('../public/fonts/fandol-kai/', import.meta.url);
  // The names of the stars share one, which only the page of the stars asks for.
  const files = readdirSync(folder).filter((file) => /^(?!stars).*\.woff2$/.test(file));
  assert.deepEqual(files.sort(), [...kai].map((mark) => mark + '.woff2').sort());
  for (const file of files)
    assert.ok(readFileSync(new URL(file, folder)).length < 16_000, file + ' is not small');
  // Its licence goes with it. A new line without a file stands in the system's own script face;
  // `npm run fonts:lines` cuts one for it and drops those of lines that are gone.
  assert.ok(existsSync(new URL('COPYING', folder)));
  // The files are named by these marks, so a line must keep the one it has.
  assert.equal(markOf('海上生明月，/ 天涯共此时。'), 'ivx8on');
});

test('the faces match the fonts the styles ask for', () => {
  const global = read('src/styles/global.css');
  const offline = read('public/offline.html');
  assert.match(global, /--font-body:\s*'Noto Sans SC Latin',\s*'Noto Sans SC',/);
  for (const file of ['scripts/content/mermaid.mjs', 'src/stars/chart.ts'])
    assert.match(read(file), /'Noto Sans SC Latin', 'Noto Sans SC',/);
  assert.match(global, /--font-display:\s*'Playfair Display',\s*'Noto Serif SC',/);
  assert.match(offline, /--font-display:\s*'Playfair Display',\s*'Noto Serif SC',/);
  assert.doesNotMatch(global, /STXingkai|Xingkai SC|华文行楷/);
  assert.doesNotMatch(offline, /STXingkai|Xingkai SC|华文行楷/);
  assert.deepEqual([...new Set(faces.map((face) => face.family))].sort(), [
    'Newsreader',
    'Noto Sans SC',
    'Noto Sans SC Latin',
    'Noto Serif SC',
    'Playfair Display',
  ]);
  const editorial = faces.filter(({ family }) => family === 'Newsreader');
  assert.deepEqual([...new Set(editorial.map((face) => face.style))].sort(), ['italic', 'normal']);
  for (const face of editorial) assert.equal(face.weight, '400 700', face.url);
});

test('only words in italics within a text are slanted, and never the Chinese of a title', () => {
  assert.match(read('src/styles/global.css'), /^  font-synthesis: none;$/m);
  assert.match(
    read('src/content/reader/reader.css'),
    /\.article-body :is\(em, i\):not\(:is\(h2, h3, h4, h5, h6\) \*\) \{\s*font-synthesis-style: auto;/,
  );
});

const sources = ['src', 'sites/home', 'sites/blog', 'sites/wiki', 'sites/docs'].flatMap((folder) =>
  readdirSync(new URL('../' + folder, import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.css'))
    .map((file) => `${folder}/${file}`),
);

test('the Latin faces cover every weight in the styles, including font shorthands', () => {
  for (const file of sources) {
    const css = read(file)
      .replace(/\/\*[^]*?\*\//g, '')
      .replace(/@font-face\s*\{[^}]*\}/g, '');
    for (const [, body] of css.matchAll(/\{([^{}]*)\}/g)) {
      const display = /var\(--font-display\)|Playfair Display/.test(body);
      const family = display ? 'Playfair Display' : 'Noto Sans SC Latin';
      const weights = body.matchAll(
        /\bfont(?:-weight)?:\s*(?:italic\s+)?(\d+|bold|normal)(?=[;\s])/g,
      );
      for (const [, value] of weights) {
        const weight = { bold: 700, normal: 400 }[value] ?? Number(value);
        assert.ok(
          faces.some((face) => {
            if (face.family !== family || !face.url.includes('/latin')) return false;
            const [from, to = from] = face.weight.split(' ').map(Number);
            return from <= weight && weight <= to;
          }),
          `${file}: ${family} ${weight}`,
        );
      }
    }
  }
});

test('the display face is asked for in italics, its only style', () => {
  // Safari sets a text in the next font of the list otherwise.
  let rules = 0;
  for (const file of sources) {
    const css = read(file).replace(/\/\*[^]*?\*\//g, '');
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!body.includes('font-family: var(--font-display)')) continue;
      rules++;
      assert.match(body, /font-style: italic;/, `${file}: ${selector.trim()}`);
    }
  }
  assert.ok(rules > 10);
});

test('every page preloads the Latin slices that its first screen uses', () => {
  const latin = [
    '/fonts/noto-sans-sc/latin-400.woff2',
    '/fonts/playfair-display-italic/latin-400.woff2',
  ];
  for (const url of latin)
    assert.ok(
      faces.some((face) => face.url === url),
      url,
    );
  for (const entry of entries) {
    const pattern = /<link\b[^>]*\bas="font"[^>]*>/g;
    const preloaded = [...read(entry).matchAll(pattern)].map(([tag]) => {
      assert.match(tag, /rel="preload"/);
      assert.match(tag, /crossorigin/);
      return tag.match(/href="([^"]+)"/)[1];
    });
    assert.deepEqual(preloaded.sort(), latin.sort(), entry);
  }
});
