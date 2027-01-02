import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

import { height } from '../../sites/docs/places.ts';
import { piece } from '../../sites/docs/ranges.ts';
import { normalizePdfText } from '../../sites/docs/search.ts';

const run = promisify(execFile);
const version = 9;
const signature = '/ByteRange';
const digest = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);

async function identify(file) {
  const hash = createHash('sha256');
  let tail = '';
  let signed = false;
  for await (const chunk of createReadStream(file)) {
    hash.update(chunk);
    if (signed) continue;
    const text = tail + chunk.toString('latin1');
    signed = text.includes(signature);
    tail = text.slice(1 - signature.length);
  }
  return { key: version + '-' + hash.digest('hex'), signed };
}

async function linearize(file, output, bytes) {
  try {
    await run('qpdf', [
      '--linearize',
      '--object-streams=generate',
      '--recompress-flate',
      '--compression-level=9',
      '--deterministic-id',
      file,
      output,
    ]);
  } catch (error) {
    // qpdf exits with a warning when it has repaired a file.
    if (error.code !== 3) return false;
  }
  const size = (await stat(output).catch(() => null))?.size;
  return size > 0 && size <= bytes * 1.05;
}

async function contents(pdf, boxes) {
  async function entry({ title, dest }) {
    if (!title.trim() || !dest) return;
    try {
      const target = typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
      const first = target?.[0];
      if (first == null) return;
      const page = (Number.isInteger(first) ? first : await pdf.getPageIndex(first)) + 1;
      if (page < 1 || page > pdf.numPages) return;
      const viewport = (await pdf.getPage(page)).getViewport({ scale: 1 });
      const y = height(viewport, target[1]?.name, target.slice(2), boxes[page - 1]);
      return { title: title.trim(), page, ...(y && { y }) };
    } catch {
      // A broken bookmark need not keep the other chapters out of the list.
    }
  }
  const outline = [];
  const headings = [];
  for (const item of (await pdf.getOutline()) ?? []) {
    const chapter = await entry(item);
    if (!chapter) continue;
    headings.push([1, chapter.page, chapter.title]);
    const items = [];
    for (const child of item.items) {
      const section = await entry(child);
      if (!section) continue;
      headings.push([2, section.page, section.title]);
      items.push(section);
    }
    outline.push({ ...chapter, items });
  }
  // Beside the pages a long list names the chapters alone. The search knows every section.
  if (headings.length > 30) for (const chapter of outline) chapter.items = [];
  return { outline, headings };
}

const paper = (r, g, b) => Math.min(r, g, b) >= 235;

function topMargin(pixels, width, height) {
  const [r, g, b] = pixels;
  if (!paper(r, g, b)) return 0;
  const stride = width * 4;
  const limit = pixels.length / stride - height;
  for (let i = 0; i < pixels.length; i += 4) {
    if (
      Math.abs(pixels[i] - r) >= 24 ||
      Math.abs(pixels[i + 1] - g) >= 24 ||
      Math.abs(pixels[i + 2] - b) >= 24
    )
      return Math.min(limit, Math.max(0, Math.floor(i / stride) - 140));
  }
  return 0;
}

async function darkInk(image) {
  const pixels = await image.clone().resize(280, null, { kernel: 'nearest' }).raw().toBuffer();
  let white = 0;
  let colour = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    if (paper(r, g, b)) white++;
    if (Math.max(r, g, b) - Math.min(r, g, b) >= 80) colour++;
  }
  const count = pixels.length / 3;
  return white >= count * 0.7 && colour <= count * 0.05;
}

async function firstPage(page, folder) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const { default: sharp } = await import('sharp');
  const width = 1400;
  const paper = page.getViewport({ scale: 1 }).width;
  const viewport = page.getViewport({ scale: width / paper });
  const whole = viewport.width > viewport.height;
  const height = whole ? Math.max(1, Math.round(viewport.height)) : 920;
  const canvas = createCanvas(width, whole ? height : Math.floor(viewport.height));
  await page.render({ canvas, viewport, background: '#fff' }).promise;
  const pixels = canvas.data();
  const top = whole ? 0 : topMargin(pixels, width, height);
  const crop = pixels.subarray(top * width * 4, (top + height) * width * 4);
  const image = sharp(crop, { raw: { width, height, channels: 4 } }).removeAlpha();
  const ink = await darkInk(image);
  const pictures = [];
  for (const format of ['avif', 'webp']) {
    for (const size of [700, width]) {
      const data = await image
        .clone()
        .resize(size)
        .toFormat(format, { quality: format === 'avif' ? 50 : 72, effort: 6 })
        .toBuffer();
      const name = 'first-page.' + digest(data) + '.' + format;
      await writeFile(path.join(folder, name), data);
      pictures.push(name);
    }
  }
  return { paper, top, width, height, whole, ink, pictures };
}

/** Where the contents of a page begin and end, in points, and whether they stand on white paper. */
async function extent(page, createCanvas) {
  const viewport = page.getViewport({ scale: 1 });
  const width = Math.ceil(viewport.width);
  const height = Math.ceil(viewport.height);
  const canvas = createCanvas(width, height);
  await page.render({ canvas, viewport, background: '#fff' }).promise;
  const bytes = canvas.data();
  const pixels = new Uint32Array(bytes.buffer, bytes.byteOffset, width * height);
  const white = (i) =>
    pixels[i] === 0xffffffff || Math.min(bytes[i * 4], bytes[i * 4 + 1], bytes[i * 4 + 2]) >= 252;
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      if (white(i)) continue;
      if (x < left) left = x;
      if (x >= right) right = x + 1;
      if (y < top) top = y;
      bottom = y + 1;
    }
  }
  let edge = 0;
  for (let x = 0; x < width; x++) edge += white(x) + white(pixels.length - 1 - x);
  for (let y = 0; y < height; y++) edge += white(y * width) + white(y * width + width - 1);
  const onPaper = edge >= (width + height) * 2 * 0.98;
  const content = await page.getTextContent();
  const text = normalizePdfText(
    content.items
      .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
      .join(''),
  );
  page.cleanup();
  return { width, height, left, right, top, bottom, onPaper, text };
}

/**
 * The part of each page that is shown: without the margins around its text, so that this stands
 * in the site's own column, and as high as what is on it. Pages of one width share their edges; one
 * with something wider on it keeps its own. A page with a colour up to its edge is shown whole, and
 * so are the other slides of its set.
 */
function shownParts(extents) {
  const edges = new Map();
  for (const width of new Set(extents.map((page) => page.width))) {
    const pages = extents.filter((page) => page.width === width && page.onPaper && page.right);
    const usual = (side, part) => {
      const places = pages.map((page) => page[side]).sort((a, b) => a - b);
      const most = places[Math.floor((places.length - 1) * part)];
      return places.filter((place) => Math.abs(place - most) <= 4);
    };
    edges.set(width, {
      left: Math.min(...usual('left', 0.1)),
      right: Math.max(...usual('right', 0.9)),
    });
  }
  const slides = new Set();
  for (const { width, height, onPaper } of extents)
    if (!onPaper && width > height) slides.add(width + ' ' + height);
  return extents.map(({ width, height, left, right, top, bottom, onPaper }) => {
    if (!onPaper || slides.has(width + ' ' + height))
      return { left: 0, top: 0, width, height, whole: true };
    const shared = edges.get(width);
    // An empty page is a short pause.
    if (!right) return { left: 0, top: 0, width, height: 24 };
    const x = Math.max(0, Math.min(left, shared.left) - 1);
    const y = Math.max(0, top - 2);
    return {
      left: x,
      top: y,
      width: Math.min(width, Math.max(right, shared.right) + 1) - x,
      height: Math.min(height, bottom + 3) - y,
    };
  });
}

/** PDF.js and what it reads beside a PDF: tables of characters, fonts and decoders. */
const library = path.dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/package.json')));
const { version: libraryVersion } = JSON.parse(
  readFileSync(path.join(library, 'package.json'), 'utf8'),
);
const libraryUrl = `/assets/pdfjs-${libraryVersion}/`;

/**
 * What PDF.js wants of a PDF to open it and to draw the first page, without the front of the file,
 * which a browser has first anyhow. It asks for these parts at once (sites/docs/ranges.ts).
 */
async function earlyParts(file, settings) {
  const { getDocument, PDFDataRangeTransport } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = await readFile(file);
  const asked = [];
  const source = new PDFDataRangeTransport(data.length, null, true);
  source.requestDataRange = (begin, end) => {
    asked.push([begin, end]);
    setImmediate(() => source.onDataRange(begin, new Uint8Array(data.subarray(begin, end))));
  };
  const task = getDocument({
    ...settings,
    range: source,
    rangeChunkSize: piece,
    disableStream: true,
    disableAutoFetch: true,
  });
  try {
    await (await (await task.promise).getPage(1)).getOperatorList();
  } finally {
    await task.destroy();
  }
  const parts = [[0, 0]];
  for (const [begin, end] of asked.sort((a, b) => a[0] - b[0])) {
    const before = parts.at(-1);
    if (begin <= before[1]) before[1] = Math.max(before[1], end);
    else parts.push([begin, end]);
  }
  const early = parts.slice(1);
  // Of a file that is not laid out for this, only the table at its end: the rest is most of it.
  const bytes = early.reduce((sum, [begin, end]) => sum + end - begin, 0);
  return bytes > 8 * piece ? early.slice(-1) : early;
}

async function inspect(file, folder) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas } = await import('@napi-rs/canvas');
  const folders = { cMapUrl: 'cmaps/', standardFontDataUrl: 'standard_fonts/', wasmUrl: 'wasm/' };
  const needs = new Set();
  const settings = {
    ...folders,
    // What is read here is what a browser will ask for.
    BinaryDataFactory: class {
      async fetch({ kind, filename }) {
        const name = folders[kind] + filename;
        const data = await readFile(path.join(library, name));
        needs.add(name);
        return new Uint8Array(data);
      }
    },
    useSystemFonts: false,
    verbosity: 0,
  };
  const task = getDocument({ url: pathToFileURL(file).href, ...settings });
  try {
    const pdf = await task.promise;
    const extents = [];
    for (let n = 1; n <= pdf.numPages; n++)
      extents.push(await extent(await pdf.getPage(n), createCanvas));
    const texts = extents.map(({ text }) => text);
    const textData = Buffer.from(JSON.stringify(texts));
    const textFile = 'text.' + digest(textData) + '.json';
    await writeFile(path.join(folder, textFile), textData);
    const boxes = shownParts(extents);
    const { outline, headings } = await contents(pdf, boxes);
    const first = await firstPage(await pdf.getPage(1), folder);
    const early = await earlyParts(file, settings);
    return { boxes, outline, headings, needs: [...needs], early, textFile, ...first };
  } finally {
    await task.destroy();
  }
}

async function prepare(file, cacheDir) {
  const { key, signed } = await identify(file);
  const folder = path.join(cacheDir, key);
  const manifest = path.join(folder, 'document.json');
  if (!existsSync(manifest)) {
    await mkdir(cacheDir, { recursive: true });
    const temporary = await mkdtemp(folder + '-');
    try {
      const output = path.join(temporary, 'read.pdf');
      const original = (await stat(file)).size;
      const optimized = !signed && (await linearize(file, output, original));
      if (!optimized) await rm(output, { force: true });
      const bytes = optimized ? (await stat(output)).size : original;
      const info = await inspect(optimized ? output : file, temporary);
      await writeFile(
        path.join(temporary, 'document.json'),
        JSON.stringify({ ...info, bytes, optimized }),
      );
      // Two files with identical contents may finish together.
      try {
        await rename(temporary, folder);
      } catch (error) {
        if (!existsSync(manifest)) throw error;
      }
    } finally {
      await rm(temporary, { force: true, recursive: true });
    }
  }
  const info = JSON.parse(await readFile(manifest, 'utf8'));
  return { ...info, folder, file: info.optimized ? path.join(folder, 'read.pdf') : file };
}

/** Only the server sees the files behind the public addresses. */
export async function prepareDocuments({ articles, sources }, cacheDir) {
  const files = new Map();
  const documents = [];
  const pending = articles.entries();
  async function worker() {
    for (const [index, article] of pending) {
      const { file, mtime, latex } = sources.get(article.slug);
      let info;
      try {
        info = await prepare(file, cacheDir);
      } catch (error) {
        const reason =
          error.name === 'PasswordException'
            ? 'PDF 需要密码，请先移除密码'
            : error.name === 'InvalidPDFException'
              ? '不是有效的 PDF，请检查文件或重新导出'
              : '无法读取 PDF，请检查文件：' + error.message;
        throw new Error(`${file}: ${reason}`, { cause: error });
      }
      const {
        bytes,
        boxes,
        outline,
        headings,
        paper,
        top,
        width,
        height,
        whole,
        ink,
        pictures,
        textFile,
      } = info;
      files.set(article.pdf.url, { file: info.file, mtime });
      if (latex) files.set(article.latex.url, latex);
      // Colour profiles are asked for only by a browser, so these two are always there.
      for (const name of [...info.needs, 'wasm/qcms_bg.wasm', 'iccs/CGATS001Compat-v2-micro.icc'])
        files.set(libraryUrl + name, { file: path.join(library, name) });
      const textUrl = '/assets/' + textFile;
      files.set(textUrl, { file: path.join(info.folder, textFile) });
      const urls = pictures.map((name) => {
        const url = '/assets/' + name;
        files.set(url, { file: path.join(info.folder, name) });
        return url;
      });
      const [avif, largeAvif, src, largeWebp] = urls;
      const preview = {
        width,
        height,
        whole,
        ink,
        src,
        avif: `${avif} 700w, ${largeAvif} 1400w`,
        webp: `${src} 700w, ${largeWebp} 1400w`,
        // In points, as the pages are.
        top: (top * paper) / width,
        page: paper,
      };
      const early = info.early.map((part) => part.join('-')).join(' ');
      const pdf = { ...article.pdf, bytes, early, pages: boxes.length, text: textUrl };
      const needs = info.needs.map((name) => libraryUrl + name);
      documents[index] = { ...article, pdf, preview, pages: boxes, outline, headings, needs };
    }
  }
  await Promise.all([worker(), worker()]);
  return { documents, files };
}
