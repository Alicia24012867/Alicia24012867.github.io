import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { decodeHTML } from 'entities';
import { openBrowser } from '../chrome.mjs';
import { webRoot } from './paths.mjs';

const dayVariables = {
  primaryColor: '#e7f3fc',
  primaryTextColor: '#203b58',
  primaryBorderColor: '#8bbbe0',
  secondaryColor: '#f7faff',
  tertiaryColor: '#ffffff',
  lineColor: '#5499d4',
  textColor: '#293b52',
  mainBkg: '#e7f3fc',
  nodeBorder: '#8bbbe0',
  clusterBkg: '#f7faff',
  clusterBorder: '#c5d9eb',
  titleColor: '#203b58',
  edgeLabelBackground: '#f7faff',
};

const nightVariables = {
  primaryColor: '#1e355a',
  primaryTextColor: '#dceafa',
  primaryBorderColor: '#4d79a0',
  secondaryColor: '#14233d',
  tertiaryColor: '#1a2b49',
  lineColor: '#8ebff0',
  textColor: '#c6d7e8',
  mainBkg: '#1e355a',
  nodeBorder: '#4d79a0',
  clusterBkg: '#14233d',
  clusterBorder: '#2b3e5d',
  titleColor: '#dceafa',
  edgeLabelBackground: '#1a2b49',
};

const fontFamily =
  "'Noto Sans SC Latin', 'Noto Sans SC', 'PingFang SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const faces = fs.readFileSync(path.join(webRoot, 'src/styles/fonts.css'), 'utf8');
const mermaidBundle = path.join(webRoot, 'node_modules/mermaid/dist/mermaid.min.js');
const mermaidPkg = JSON.parse(
  fs.readFileSync(path.join(webRoot, 'node_modules/mermaid/package.json'), 'utf8'),
);
const styleDigest = crypto
  .createHash('sha256')
  .update(
    JSON.stringify({ v: mermaidPkg.version, dayVariables, nightVariables, fontFamily, faces }),
  )
  .digest('hex')
  .slice(0, 12);

const figurePattern =
  /<figure class="article-mermaid">([\s\S]*?)<pre class="mermaid-source">([\s\S]*?)<\/pre><div class="mermaid-canvas" hidden><\/div><\/figure>/g;

/** One shared headless Chrome page, launched only on a cache miss and closed after the build. */
let session;
let renderQueue = Promise.resolve();

async function openMermaidPage() {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/mermaid.min.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      fs.createReadStream(mermaidBundle).pipe(res);
      return;
    }
    if (pathname.startsWith('/fonts/')) {
      const target = path.join(webRoot, 'public', decodeURIComponent(pathname));
      if (target.startsWith(path.join(webRoot, 'public/fonts')) && fs.existsSync(target)) {
        res.writeHead(200, { 'Content-Type': 'font/woff2' });
        fs.createReadStream(target).pipe(res);
        return;
      }
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><style>
      ${faces}
      body { margin: 0; font-family: ${fontFamily}; }
    </style><script src="/mermaid.min.js"></script></head><body></body></html>`);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  const browser = await openBrowser({ size: '1280,900' });
  try {
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await browser.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });
    await browser.send('Page.enable', {}, sessionId);
    await browser.send('Runtime.enable', {}, sessionId);
    const loaded = browser.next('Page.loadEventFired');
    await browser.send('Page.navigate', { url: `http://127.0.0.1:${port}/` }, sessionId);
    await loaded;
    await browser.send(
      'Runtime.evaluate',
      {
        awaitPromise: true,
        expression: `Promise.all([...document.fonts]
          .filter(face => face.family.includes('Noto Sans SC'))
          .map(face => face.load())).then(() => document.fonts.ready)`,
      },
      sessionId,
    );
    return { browser, server, sessionId };
  } catch (error) {
    browser.close();
    server.close();
    throw error;
  }
}

export async function closeMermaidRenderer() {
  const current = session;
  session = undefined;
  if (!current) return;
  try {
    const { browser, server } = await current;
    browser.close();
    server.close();
  } catch {
    // Nothing left to close.
  }
}

function renderInBrowser(source, { lang, idPrefix }) {
  const task = renderQueue.then(async () => {
    session ??= openMermaidPage();
    const { browser, sessionId } = await session;
    const payload = JSON.stringify({
      source,
      lang: lang || '',
      idPrefix,
      dayVariables,
      nightVariables,
      fontFamily,
    });
    const result = await browser.send(
      'Runtime.evaluate',
      {
        awaitPromise: true,
        returnByValue: true,
        expression: `(async () => {
          const { source, lang, idPrefix, dayVariables, nightVariables, fontFamily } = ${payload};
          const out = {};
          for (const [mode, vars] of [['day', dayVariables], ['night', nightVariables]]) {
            mermaid.initialize({
              startOnLoad: false,
              securityLevel: 'strict',
              htmlLabels: false,
              logLevel: 'error',
              theme: mode === 'night' ? 'dark' : 'base',
              themeVariables: { ...vars, fontFamily },
              fontFamily,
              flowchart: { curve: 'basis', useMaxWidth: true },
              sequence: { useMaxWidth: true },
              suppressErrorRendering: true,
            });
            const scratch = document.createElement('div');
            scratch.lang = lang;
            document.body.append(scratch);
            const id = idPrefix + '-' + mode;
            try {
              const { svg } = await mermaid.render(id, source, scratch);
              out[mode] = svg;
            } finally {
              scratch.remove();
              document.getElementById(id)?.remove();
              document.getElementById('d' + id)?.remove();
            }
          }
          return out;
        })()`,
      },
      sessionId,
    );
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ||
          result.exceptionDetails.text ||
          'Mermaid render failed',
      );
    }
    const { day, night } = result.result?.value ?? {};
    if (
      typeof day !== 'string' ||
      !day.includes('<svg') ||
      typeof night !== 'string' ||
      !night.includes('<svg')
    ) {
      throw new Error('Mermaid produced no SVG output');
    }
    return { day, night };
  });
  renderQueue = task.catch(() => {});
  return task;
}

/**
 * Pre-renders every Mermaid diagram in `html` into paired day/night static SVGs at build time,
 * cached on disk by content hash so unchanged builds never launch Chrome and zero Mermaid code
 * ships to the browser.
 */
export async function renderStaticMermaid(
  html,
  { lang = '', cacheDir = path.join(webRoot, 'node_modules/.vite/mermaid-svgs'), warn } = {},
) {
  if (!html.includes('class="article-mermaid"')) return html;
  const matches = [...html.matchAll(figurePattern)];
  if (!matches.length) return html;

  const rendered = [];
  for (const [index, [, before, encodedSource]] of matches.entries()) {
    const source = decodeHTML(encodedSource).trim();
    const digest = crypto
      .createHash('sha256')
      .update(`${styleDigest}\0${lang}\0${index}\0${source}`)
      .digest('hex')
      .slice(0, 16);
    const cacheFile = cacheDir && path.join(cacheDir, `${digest}.json`);
    let pair;
    if (cacheFile && fs.existsSync(cacheFile)) {
      try {
        pair = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      } catch {
        pair = undefined;
      }
    }
    if (!pair) {
      try {
        pair = await renderInBrowser(source, { lang, idPrefix: `aliciaMermaid${digest}` });
        if (cacheFile) {
          fs.mkdirSync(cacheDir, { recursive: true });
          fs.writeFileSync(cacheFile, JSON.stringify(pair));
        }
      } catch (error) {
        warn?.(`Mermaid diagram rendered as source fallback: ${error.message}`);
      }
    }
    rendered.push(
      pair
        ? `<figure class="article-mermaid is-rendered">${before}<pre class="mermaid-source">${encodedSource}</pre><div class="mermaid-canvas"><div class="mermaid-svg is-day" role="img" aria-label="Mermaid diagram">${pair.day}</div><div class="mermaid-svg is-night" role="img" aria-label="Mermaid diagram">${pair.night}</div></div></figure>`
        : null,
    );
  }

  let cursor = 0;
  return html.replace(figurePattern, (full) => rendered[cursor++] ?? full);
}
