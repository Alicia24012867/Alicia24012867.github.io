import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const version = 3;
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

async function contents(pdf) {
  async function entry({ title, dest }) {
    if (!title.trim() || !dest) return;
    try {
      const target = typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
      const first = target?.[0];
      if (first == null) return;
      const page = (Number.isInteger(first) ? first : await pdf.getPageIndex(first)) + 1;
      if (page >= 1 && page <= pdf.numPages) return { title: title.trim(), page };
    } catch {
      // A broken bookmark need not keep the other chapters out of the list.
    }
  }
  const outline = [];
  let count = 0;
  for (const item of (await pdf.getOutline()) ?? []) {
    const chapter = await entry(item);
    if (!chapter) continue;
    const items = [];
    count++;
    for (const child of item.items) {
      if (count > 30) break;
      const section = await entry(child);
      if (section) {
        items.push(section);
        count++;
      }
    }
    outline.push({ ...chapter, items });
  }
  if (count > 30) for (const chapter of outline) chapter.items = [];
  return outline;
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
  return { paper, width, height, whole, ink, pictures };
}

async function inspect(file, folder) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root = path.dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/package.json')));
  const task = getDocument({
    url: pathToFileURL(file).href,
    cMapUrl: path.join(root, 'cmaps/'),
    standardFontDataUrl: path.join(root, 'standard_fonts/'),
    iccUrl: path.join(root, 'iccs/'),
    wasmUrl: path.join(root, 'wasm/'),
    useSystemFonts: false,
    verbosity: 0,
  });
  try {
    const pdf = await task.promise;
    const outline = await contents(pdf);
    return { pages: pdf.numPages, outline, ...(await firstPage(await pdf.getPage(1), folder)) };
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
      const { file, mtime } = sources.get(article.slug);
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
      const { bytes, pages, outline, paper, width, height, whole, ink, pictures, folder } = info;
      files.set(article.pdf.url, { file: info.file, mtime });
      const urls = pictures.map((name) => {
        const url = '/assets/' + name;
        files.set(url, { file: path.join(folder, name) });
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
      };
      // A point is 1/72 inch, and a pixel 1/96.
      const pdf = { ...article.pdf, bytes, pages, width: Math.round((paper * 4) / 3) };
      documents[index] = { ...article, pdf, preview, outline };
    }
  }
  await Promise.all([worker(), worker()]);
  return { documents, files };
}
