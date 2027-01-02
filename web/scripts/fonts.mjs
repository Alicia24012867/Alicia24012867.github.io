// Copies the site's fonts from Google Fonts into public/fonts/ and writes the matching
// src/styles/fonts.css, so pages load them from the site itself. The files are the ones
// Google serves to current browsers, sliced by character range, so each page downloads
// only the slices its text uses. Run `npm run fonts:fetch` after changing `families`.
//
// Noto Sans SC sets the body text; Playfair Display (italic) and Noto Serif SC pair for
// headings and display titles so Chinese headings render consistently across platforms
// (and Noto Serif SC also backs the reader's serif option). The numbered CJK slices of both
// Chinese families go to src/styles/slices.css, which holds up no page: scripts/opening.mjs
// lets it come in last.
//
// Google's Noto Sans SC sets the curly quotes ‘ ’ “ ” full width, as Chinese text wants, and
// leaves out their Latin-width forms, so English showed a gap after each. The last face adds
// those forms, made by scripts/proportional_quotes.py from Noto Sans JP (the same typeface),
// which needs Python 3 with fontTools and brotli; global.css uses them outside Chinese text.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as prettier from 'prettier';
import { fetchOk } from './google-fonts.mjs';

const root = path.resolve(import.meta.dirname, '..');
const families = [
  'Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700',
  'Noto Sans SC:wght@400..700',
  'Noto Serif SC:wght@400..700',
  'Playfair Display:ital,wght@1,500..600',
];
const request = (...names) =>
  'https://fonts.googleapis.com/css2?' +
  names.map((family) => 'family=' + family.replaceAll(' ', '+')).join('&') +
  '&display=swap';
const quotes = '‘’“”';
const latinQuotes =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&text=' +
  encodeURIComponent(quotes);
const python = process.env.FONTS_PYTHON || 'python3';
const fontsDir = path.join(root, 'public/fonts');
const stylesheet = path.join(root, 'src/styles/fonts.css');
const sliceSheet = path.join(root, 'src/styles/slices.css');

async function fetchFaces(url, latinOnly = false) {
  const css = await (await fetchOk(url)).text();
  const faces = [];
  for (const [, label, body] of css.matchAll(
    /(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/g,
  )) {
    if (latinOnly && label !== 'latin') continue;
    const value = (name) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
    const family = value('font-family').replaceAll("'", '');
    const style = value('font-style');
    const weight = value('font-weight');
    const source = body.match(/url\(([^)]+)\)/)?.[1];
    // Character slices are numbered in the file name; script subsets are named in a comment.
    const slice = label ?? source?.match(/\.(\d+)\.woff2$/)?.[1];
    if (!source || !slice) throw new Error(`无法辨认 Google 字体样式表中的字体：\n${body}`);
    const folder =
      family.toLowerCase().replaceAll(' ', '-') + (style === 'italic' ? '-italic' : '');
    const suffix = weight.includes(' ') ? '' : '-' + weight;
    faces.push({
      family,
      style,
      weight,
      range: value('unicode-range'),
      source,
      file: `${folder}/${slice}${suffix}.woff2`,
    });
  }
  if (!faces.length) throw new Error(`没有找到字体：${url}`);
  return faces;
}

const faces = await fetchFaces(request(...families));
faces.push(...(await fetchFaces(request('Playfair Display:ital,wght@1,400'))));
const chinese = faces.find(
  (face) => face.family === 'Noto Sans SC' && face.file.endsWith('/latin.woff2'),
);
// Browsers choose a weight before looking for a character. A separate family keeps the
// variable Chinese faces available at every weight, including for the four quotes.
const range = chinese.range.replace(/U\+2000-206F/i, 'U+2000-2017, U+201A-201B, U+201E-206F');
if (range === chinese.range) throw new Error('请检查西文字体中弯引号的范围');
for (const weight of [400, 500, 600, 700]) {
  const [latin] = await fetchFaces(request(`Noto Sans SC:wght@${weight}`), true);
  faces.push({ ...latin, family: 'Noto Sans SC Latin', range });
}
// Defined last, so browsers take the four quotes from it rather than from the slices.
const quoteFace = {
  ...chinese,
  range: 'U+2018-2019, U+201c-201d',
  file: 'noto-sans-sc/quotes.woff2',
};
if (new Set([...faces, quoteFace].map((face) => face.file)).size !== faces.length + 1)
  throw new Error('两个字体的文件名相同');

// Reuse the built quotes slice when Noto Sans SC's Latin slice has not changed.
const readMaybe = (file) => (fs.existsSync(file) ? fs.readFileSync(file) : undefined);
const previousLatin = readMaybe(path.join(fontsDir, chinese.file));
const previousQuotes = readMaybe(path.join(fontsDir, quoteFace.file));

let bytes = 0;
for (let i = 0; i < faces.length; i += 8) {
  await Promise.all(
    faces.slice(i, i + 8).map(async (face) => {
      const data = Buffer.from(await (await fetchOk(face.source)).arrayBuffer());
      fs.mkdirSync(path.dirname(path.join(fontsDir, face.file)), { recursive: true });
      fs.writeFileSync(path.join(fontsDir, face.file), data);
      bytes += data.length;
    }),
  );
}

const currentLatin = fs.readFileSync(path.join(fontsDir, chinese.file));
if (!previousQuotes || !previousLatin?.equals(currentLatin)) {
  const latinCss = await (await fetchOk(latinQuotes)).text();
  const latinSource = latinCss.match(/url\(([^)]+)\)/)?.[1];
  if (!latinSource) throw new Error(`无法辨认西文引号的样式表：\n${latinCss}`);
  const latinFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fonts-')), 'quotes.woff2');
  fs.writeFileSync(latinFile, Buffer.from(await (await fetchOk(latinSource)).arrayBuffer()));
  const build = spawnSync(
    python,
    [
      path.join(import.meta.dirname, 'proportional_quotes.py'),
      path.join(fontsDir, chinese.file),
      latinFile,
      path.join(fontsDir, quoteFace.file),
    ],
    { encoding: 'utf8' },
  );
  fs.rmSync(path.dirname(latinFile), { recursive: true, force: true });
  if (build.status !== 0) {
    process.stderr.write(build.stderr || build.error?.message || '');
    throw new Error(
      `生成引号需要 Python 3、fontTools 和 brotli（${python} -m pip install ` +
        'fonttools brotli），可用 FONTS_PYTHON 指定解释器',
    );
  }
}
bytes += fs.statSync(path.join(fontsDir, quoteFace.file)).size;

const rule = (face) =>
  `${face === quoteFace ? '/* The quotes with their Latin-width forms; see scripts/fonts.mjs. */\n' : ''}@font-face {
  font-family: '${face.family}';
  font-style: ${face.style};
  font-weight: ${face.weight};
  font-display: swap;
  src: url('/fonts/${face.file}') format('woff2');
  unicode-range: ${face.range};
}`;
const isSlice = (face) => /\/\d+\.woff2$/.test(face.file);
// Keep the two copies of each long character range within reach of gzip.
const sans = faces.filter((face) => isSlice(face) && face.family === 'Noto Sans SC');
const serif = faces.filter((face) => isSlice(face) && face.family === 'Noto Serif SC');
if (sans.length !== serif.length || sans.some((face, i) => face.range !== serif[i].range))
  throw new Error('两套中文字体的切片范围不一致');
const header = `/* Generated by \`npm run fonts:fetch\` (scripts/fonts.mjs) from Google Fonts; do not edit. */`;
for (const [sheet, its] of [
  [stylesheet, [...faces.filter((face) => !isSlice(face)), quoteFace]],
  [sliceSheet, sans.flatMap((face, i) => [face, serif[i]])],
])
  fs.writeFileSync(
    sheet,
    await prettier.format(`${header}\n${its.map(rule).join('\n')}\n`, {
      ...(await prettier.resolveConfig(sheet)),
      filepath: sheet,
    }),
  );
console.log(
  `${faces.length + 1} font files (${(bytes / 1024 / 1024).toFixed(2)} MB) in public/fonts/`,
);
