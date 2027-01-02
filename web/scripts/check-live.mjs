import assert from 'node:assert/strict';
import fs from 'node:fs';
import tls from 'node:tls';
import { published } from '../src/config/sites.mjs';

const sites = {
  home: (process.env.SITE_HOME_URL || published.home).replace(/\/$/, ''),
  blog: (process.env.SITE_BLOG_URL || published.blog).replace(/\/$/, ''),
  wiki: (process.env.SITE_WIKI_URL || published.wiki).replace(/\/$/, ''),
  docs: (process.env.SITE_DOCS_URL || published.docs).replace(/\/$/, ''),
};
const certMinDays = Number(process.env.CERT_MIN_DAYS || 14);
const timeoutMs = Number(process.env.CHECK_TIMEOUT_MS || 15000);
const maxAttempts = Number(process.env.CHECK_ATTEMPTS || 3);

const summary = [];

// The schedule runs this where none of the site's packages are (.github/workflows/monitor.yml).
const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decoded = (text) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi, (_, decimal, hex, name) =>
    name ? named[name.toLowerCase()] : String.fromCodePoint(decimal ?? parseInt(hex, 16)),
  );

async function request(url, { method = 'GET', expectedStatus = 200, headers } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { ...headers, 'user-agent': 'alicia-live-monitor/1.0' },
      });
      if (response.status !== expectedStatus) {
        throw new Error(
          `${method} ${url} returned ${response.status} (expected ${expectedStatus})`,
        );
      }
      const text = method === 'HEAD' ? '' : await response.text();
      return { response, text };
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts)
        await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
  throw lastError;
}

function checkCertificate(siteUrl) {
  const { hostname, port, protocol } = new URL(siteUrl);
  if (protocol !== 'https:') return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const socket = tls.connect(
      { host: hostname, port: Number(port) || 443, servername: hostname, timeout: timeoutMs },
      () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        if (!cert?.valid_to) return reject(new Error(`${hostname}: missing peer certificate`));
        const expiresAt = Date.parse(cert.valid_to);
        const daysLeft = Math.floor((expiresAt - Date.now()) / 86400000);
        if (daysLeft < certMinDays) {
          return reject(
            new Error(`${hostname}: TLS certificate expires in ${daysLeft}d (< ${certMinDays}d)`),
          );
        }
        resolve({ hostname, daysLeft, validTo: cert.valid_to });
      },
    );
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error(`${hostname}: TLS handshake timed out`));
    });
    socket.on('error', reject);
  });
}

function assertPageHeaders(url, headers) {
  assert.equal(headers.get('access-control-allow-origin'), '*', `${url}: missing CORS header`);
  assert.match(headers.get('cache-control') || '', /\bno-cache\b/i, `${url}: expected no-cache`);
}

async function firstPage(site) {
  const url = site + '/';
  const plain = await request(url, { headers: { 'accept-encoding': 'identity' } });
  const packed = await request(url, { headers: { 'accept-encoding': 'br' } });
  assert.equal(plain.response.headers.get('content-encoding'), null, `${url}：原页经过了压缩`);
  assert.equal(packed.response.headers.get('content-encoding'), 'br', `${url}：没有使用 Brotli`);
  assert.ok(packed.text === plain.text, `${url}：Brotli 解压后的页面与原页不同`);
  return plain;
}

function extractLocs(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

function extractJsonLd(html, url) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, `${url}: missing application/ld+json`);
  return JSON.parse(match[1]);
}

async function run() {
  // 1. TLS certificate expiry on all four sites
  for (const url of Object.values(sites)) {
    const cert = await checkCertificate(url);
    if (cert) summary.push(`- TLS \`${cert.hostname}\`: OK (${cert.daysLeft} days left)`);
  }

  // 2. Homepage core routes, rel="me", and shared font 30-day cache header
  const { response: homeRes, text: homeHtml } = await firstPage(sites.home);
  assertPageHeaders(`${sites.home}/`, homeRes.headers);
  assert.match(homeHtml, /<h1 id="hero-title">/, 'home: missing hero heading');
  assert.match(homeHtml, /\brel="[^"]*\bme\b[^"]*"/, 'home: missing rel="me" profile link');
  const fontMatch = homeHtml.match(/href="(\/fonts\/[^"]+\.woff2)"/);
  assert.ok(fontMatch, 'home: missing preloaded /fonts/*.woff2 link');
  const fontUrl = `${sites.home}${fontMatch[1]}`;
  const { response: fontRes } = await request(fontUrl, { method: 'HEAD' });
  assert.equal(fontRes.headers.get('access-control-allow-origin'), '*', `${fontUrl}: missing CORS`);
  assert.match(
    fontRes.headers.get('cache-control') || '',
    /\bmax-age=2592000\b/i,
    `${fontUrl}: expected 30-day font Cache-Control`,
  );
  summary.push(`- Fonts \`${fontMatch[1]}\`: OK (${fontRes.headers.get('cache-control')})`);

  for (const [pathname, pattern] of [
    ['/about/', /<h1>About<span>\.<\/span><\/h1>/],
    ['/guestbook/', /<h1>Guestbook<span>\.<\/span><\/h1>/],
    ['/sky/', /<h1>Look up<span>\.<\/span><\/h1>/],
    ['/observatory/', /<h1>The Observatory<\/h1>/],
  ]) {
    const { response, text } = await request(`${sites.home}${pathname}`);
    assertPageHeaders(`${sites.home}${pathname}`, response.headers);
    assert.match(text, pattern, `home${pathname}: unexpected heading`);
  }

  // 3. Blog listing, feeds, sitemap, and every public post (JSON-LD + static Mermaid)
  const { response: blogRes, text: blogHtml } = await firstPage(sites.blog);
  assertPageHeaders(`${sites.blog}/`, blogRes.headers);
  assert.match(blogHtml, /<h1>Writing/, 'blog: missing heading');

  const { text: rss } = await request(`${sites.blog}/rss.xml`);
  assert.match(rss, /<rss\b/, 'blog rss.xml invalid');
  const { text: atom } = await request(`${sites.blog}/atom.xml`);
  assert.match(atom, /<feed\b/, 'blog atom.xml invalid');

  const { text: blogSitemap } = await request(`${sites.blog}/sitemap.xml`);
  const blogPosts = extractLocs(blogSitemap).filter((loc) => new URL(loc).pathname !== '/');
  assert.ok(blogPosts.length > 0, 'blog sitemap has no posts');
  let mermaidChecked = 0;
  for (const postUrl of blogPosts) {
    const { response, text } = await request(postUrl);
    assertPageHeaders(postUrl, response.headers);
    assert.match(text, /<article class="article-body"/, `${postUrl}: missing static body`);
    const ld = extractJsonLd(text, postUrl);
    assert.equal(ld['@type'], 'BlogPosting', `${postUrl}: expected BlogPosting JSON-LD`);
    // The tag itself: the page's styles, or its words, can name the class without a diagram.
    if (text.includes('<figure class="article-mermaid')) {
      assert.match(text, /mermaid-svg is-day/, `${postUrl}: missing static day Mermaid SVG`);
      assert.match(text, /mermaid-svg is-night/, `${postUrl}: missing static night Mermaid SVG`);
      mermaidChecked++;
    }
  }
  summary.push(
    `- Blog: OK (${blogPosts.length} posts verified, ${mermaidChecked} with static Mermaid, RSS/Atom OK)`,
  );

  // 4. Wiki listing and every public note (TechArticle JSON-LD)
  const { response: wikiRes, text: wikiHtml } = await firstPage(sites.wiki);
  assertPageHeaders(`${sites.wiki}/`, wikiRes.headers);
  assert.match(wikiHtml, /<h1>Notebook/, 'wiki: missing heading');

  const { text: wikiSitemap } = await request(`${sites.wiki}/sitemap.xml`);
  const wikiNotes = extractLocs(wikiSitemap).filter((loc) => new URL(loc).pathname !== '/');
  assert.ok(wikiNotes.length > 0, 'wiki sitemap has no notes');
  for (const noteUrl of wikiNotes) {
    const { response, text } = await request(noteUrl);
    assertPageHeaders(noteUrl, response.headers);
    assert.match(text, /<article class="article-body"/, `${noteUrl}: missing static body`);
    const ld = extractJsonLd(text, noteUrl);
    assert.equal(ld['@type'], 'TechArticle', `${noteUrl}: expected TechArticle JSON-LD`);
  }
  summary.push(`- Wiki: OK (${wikiNotes.length} notes verified)`);

  // 5. Documents can be read a page at a time, even when a file is large.
  const { response: docsRes, text: listing } = await firstPage(sites.docs);
  assertPageHeaders(sites.docs + '/', docsRes.headers);
  assert.match(listing, /<h1>Documents<span>\.<\/span><\/h1>/);
  const { text: sitemap } = await request(sites.docs + '/sitemap.xml');
  assert.match(sitemap, /<urlset\b/, 'docs sitemap is not XML');
  const paths = extractLocs(sitemap).map((loc) => new URL(decoded(loc)).pathname);
  assert.ok(paths.includes('/'), 'docs sitemap has no listing');
  const pages = paths.filter((path) => path !== '/');
  const listed = new Set(
    [...listing.matchAll(/\shref="(\/[^"]+\/read\/)"/g)].map(([, href]) => href),
  );
  assert.equal(listed.size, pages.length, 'docs listing and sitemap disagree');
  for (const path of pages) {
    const url = sites.docs + path;
    assert.ok(listing.includes(`href="${path}"`), url);
    const { response, text } = await request(url);
    assertPageHeaders(url, response.headers);
    assert.match(text, /<h1 class="article-title"/, url);
    const ld = extractJsonLd(text, url);
    assert.equal(
      ld['@type'],
      /^\/papers\/.+/.test(path) ? 'ScholarlyArticle' : 'LearningResource',
      url,
    );
    const pdf = new URL(ld.encoding.contentUrl);
    assert.equal(pdf.pathname, path + path.split('/').at(-2) + '.pdf', url);
    assert.ok(listed.has(path + 'read/'), url);
    const readerUrl = url + 'read/';
    const { response: readerRes, text: readerHtml } = await request(readerUrl);
    assertPageHeaders(readerUrl, readerRes.headers);
    assert.equal(
      decoded(readerHtml.match(/\sdata-pdf="([^"]+)"/)?.[1] || ''),
      pdf.pathname,
      readerUrl,
    );
    // A browser runs PDF.js only as a script, whatever the server's list of types says.
    const engine = readerHtml.match(/\shref="(\/assets\/pdf\.min\.[^"]+\.mjs)"/)?.[1];
    assert.ok(engine, readerUrl);
    const { response: script } = await request(sites.docs + engine, { method: 'HEAD' });
    assert.match(script.headers.get('content-type') || '', /^text\/javascript(?:;|$)/, engine);
    const address = sites.docs + pdf.pathname;
    const { response: head } = await request(address, { method: 'HEAD' });
    assertPageHeaders(address, head.headers);
    assert.match(head.headers.get('content-type') || '', /^application\/pdf(?:;|$)/i, address);
    assert.equal(head.headers.get('accept-ranges'), 'bytes', address);
    const bytes = Number(readerHtml.match(/\sdata-bytes="(\d+)"/)?.[1]);
    assert.ok(bytes > 0, readerUrl);
    assert.equal(Number(head.headers.get('content-length')), bytes, address);
    const { response: range } = await request(address, {
      headers: { Range: `bytes=${bytes - 1}-${bytes - 1}` },
      expectedStatus: 206,
    });
    assert.equal(
      range.headers.get('content-range'),
      `bytes ${bytes - 1}-${bytes - 1}/${bytes}`,
      address,
    );
    assert.equal(range.headers.get('etag'), head.headers.get('etag'), address);
  }
  summary.push(`- Docs: OK (${pages.length} documents, reading pages, and PDF ranges verified)`);

  summary.push('- Brotli: OK across home, blog, wiki, and docs');

  // 6. One search for all four sites, and the text of a PDF for it
  let search;
  for (const base of Object.values(sites)) {
    const { text } = await request(base + '/search.json');
    search ??= text;
    assert.ok(text === search, base + ' has a different search index');
  }
  const index = JSON.parse(search);
  for (const name of Object.keys(sites))
    assert.ok(Array.isArray(index[name]), 'Missing search pages for ' + name);
  const file = index.docs[0]?.pdf?.text;
  assert.ok(file, 'No PDF text in the search index');
  const { response, text } = await request(sites.docs + file);
  assert.equal(response.headers.get('access-control-allow-origin'), '*', file + ' missing CORS');
  assert.ok(
    JSON.parse(text).some((page) => page.trim()),
    'Empty PDF text',
  );
  summary.push('- Search: OK across all four sites, including PDF text');

  // 7. True HTTP 404 on unknown paths across all four sites
  for (const [name, base] of Object.entries(sites)) {
    const missingUrl = `${base}/__healthcheck_missing_404__/`;
    const { response } = await request(missingUrl, { expectedStatus: 404 });
    assert.match(
      response.headers.get('cache-control') || '',
      /\bno-cache\b/i,
      `${name} 404: expected no-cache`,
    );
  }
  summary.push('- 404 handling: OK across home, blog, wiki, and docs');

  const report = `### Live site health check passed\n\n${summary.join('\n')}\n`;
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }
}

run().catch((error) => {
  console.error('Live site health check failed:', error);
  process.exit(1);
});
