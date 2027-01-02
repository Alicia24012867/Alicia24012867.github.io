import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const site = 'https://nymphilia.com';

/** The worker in a sandbox, with a network that can be cut and caches kept in memory. */
function worker(origin = site) {
  const clock = { now: 1e12 };
  const network = { online: true, files: new Map(), fetched: [] };
  const stores = new Map();
  // Like the real caches, addresses are read relative to the worker's site.
  const keyOf = (request) =>
    new URL(typeof request === 'string' ? request : request.url, origin).href;
  const cache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async put(request, response) {
        entries.delete(keyOf(request));
        entries.set(keyOf(request), await response.text());
      },
      async match(request) {
        const body = entries.get(keyOf(request));
        return body === undefined ? undefined : new Response(body, { headers: { 'x-kept': name } });
      },
      async keys() {
        return [...entries.keys()].map((url) => ({ url }));
      },
      async delete(request) {
        return entries.delete(keyOf(request));
      },
      async add(request) {
        const response = await fetch(request);
        entries.set(keyOf(request), await response.text());
      },
    };
  };
  async function fetch(request) {
    const url = keyOf(request);
    network.fetched.push(url);
    await network.line;
    if (!network.online) throw new TypeError('Failed to fetch');
    const parsed = new URL(url);
    const file =
      network.files.get(url) ??
      (parsed.origin === origin ? network.files.get(parsed.pathname) : undefined);
    const response = new Response(file?.body ?? 'Not found', {
      status: file ? 200 : 404,
      headers: { 'content-type': file?.type ?? 'text/html; charset=utf-8' },
    });
    // Same-site answers are basic; cross-origin CORS answers (such as shared fonts) are cors.
    Object.defineProperty(response, 'type', {
      value: parsed.origin === origin ? 'basic' : 'cors',
    });
    return response;
  }
  const listeners = {};
  const self = {
    location: new URL(origin + '/sw.js'),
    addEventListener: (type, listener) => (listeners[type] = listener),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    registration: { navigationPreload: { enable: async () => {} } },
  };
  const caches = {
    open: async (name) => cache(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (request, { cacheName }) => cache(cacheName).match(request),
  };
  // A worker's relative addresses are on its own site.
  class SiteRequest extends Request {
    constructor(input, init) {
      super(new URL(input, origin), init);
    }
  }
  vm.runInNewContext(read('public/sw.js'), {
    self,
    caches,
    fetch,
    Request: SiteRequest,
    Response,
    URL,
    Set,
    Date: { now: () => clock.now },
  });

  async function settle(event, answer) {
    const pending = event.pending;
    const response = await answer;
    for (let done = 0; done < pending.length; ) {
      const count = pending.length;
      await Promise.all(pending.slice(done));
      done = count;
    }
    return response;
  }
  return {
    network,
    clock,
    stores,
    kept: (name) => [...(stores.get(name)?.keys() ?? [])],
    async lifecycle() {
      for (const type of ['install', 'activate']) {
        const event = { pending: [], waitUntil: (promise) => event.pending.push(promise) };
        listeners[type](event);
        await settle(event);
      }
    },
    /** A page's message, once the worker has finished with it. */
    async message(data) {
      const event = { data, pending: [], waitUntil: (promise) => event.pending.push(promise) };
      listeners.message(event);
      await settle(event);
    },
    /**
     * What the page gets for a request, once the worker has finished with it. `preload` is the
     * answer to what the browser asked before the worker (navigation preload).
     */
    async get(path, { mode = 'cors', method = 'GET', headers = {}, preload } = {}) {
      let answer;
      const event = {
        request: { url: new URL(path, origin).href, mode, method, headers: new Headers(headers) },
        preloadResponse: Promise.resolve(preload),
        pending: [],
        respondWith: (promise) => (answer = promise),
        waitUntil: (promise) => event.pending.push(promise),
      };
      listeners.fetch(event);
      if (!answer) return 'browser';
      const response = await settle(event, answer);
      return {
        status: response.status,
        body: await response.text(),
        kept: response.headers.get('x-kept'),
      };
    },
  };
}

const page = (body) => ({ body: `<title>${body}</title>`, type: 'text/html; charset=utf-8' });

test('pages come from the network, and are kept by their path', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  sw.network.files.set('/blog/moments/', page('Moments'));
  await sw.lifecycle();
  assert.deepEqual(sw.kept('alicia-files-v1'), [site + '/offline.html']);
  const online = await sw.get('/blog/moments/?q=sky', { mode: 'navigate' });
  assert.deepEqual(online, { status: 200, body: '<title>Moments</title>', kept: null });
  assert.deepEqual(sw.kept('alicia-pages-v1'), [site + '/blog/moments/']);
  // A missing page is shown as the server has it, and not kept; nor are feeds opened as pages.
  assert.equal((await sw.get('/blog/missing/', { mode: 'navigate' })).status, 404);
  sw.network.files.set('/sitemap.xml', { body: '<urlset/>', type: 'application/xml' });
  assert.equal((await sw.get('/sitemap.xml', { mode: 'navigate' })).body, '<urlset/>');
  assert.deepEqual(sw.kept('alicia-pages-v1'), [site + '/blog/moments/']);
});

test('without a connection, a kept page opens, and any other shows the offline note', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  sw.network.files.set('/blog/moments/', page('Moments'));
  await sw.lifecycle();
  await sw.get('/blog/moments/', { mode: 'navigate' });
  sw.network.online = false;
  assert.equal(
    (await sw.get('/blog/moments/?q=sky', { mode: 'navigate' })).body,
    '<title>Moments</title>',
  );
  assert.equal((await sw.get('/about/', { mode: 'navigate' })).body, '<title>Offline</title>');
});

test('a page opened by the router is also available offline at its own address', async () => {
  const sw = worker('https://wiki.nymphilia.com');
  sw.network.files.set('/topic/note/', page('Note'));
  await sw.get('/topic/note/?q=code');
  assert.equal(await sw.get('/api/private/'), 'browser');
  sw.network.online = false;
  assert.equal((await sw.get('/topic/note/', { mode: 'navigate' })).body, '<title>Note</title>');
  assert.equal((await sw.get('/topic/note/?q=test')).body, '<title>Note</title>');
});

test('built files are kept once and then never fetched again', async () => {
  const sw = worker();
  sw.network.files.set('/assets/global-abc.js', { body: 'code', type: 'text/javascript' });
  await sw.get('/assets/global-abc.js');
  sw.network.fetched.length = 0;
  sw.network.online = false;
  assert.deepEqual(await sw.get('/assets/global-abc.js'), {
    status: 200,
    body: 'code',
    kept: 'alicia-assets-v1',
  });
  assert.deepEqual(sw.network.fetched, []);
});

test('fonts and pictures show the kept copy, and fetch a fresh one for next time', async () => {
  const sw = worker();
  sw.network.files.set('/images/summer-sky.webp', { body: 'old sky', type: 'image/webp' });
  await sw.get('/images/summer-sky.webp');
  sw.network.files.set('/images/summer-sky.webp', { body: 'new sky', type: 'image/webp' });
  assert.equal((await sw.get('/images/summer-sky.webp')).body, 'old sky');
  assert.equal((await sw.get('/images/summer-sky.webp')).body, 'new sky');
});

test('a page fetched ahead opens at once for a minute, but a reload always asks', async () => {
  const sw = worker();
  sw.network.files.set('/moments/', page('Moments'));
  await sw.get('/moments/', { mode: 'no-cors' });
  sw.network.files.set('/moments/', page('Moments, edited'));
  assert.equal((await sw.get('/moments/?q=sky')).body, '<title>Moments</title>');
  assert.equal(sw.network.fetched.length, 1);
  sw.clock.now += 61_000;
  assert.equal((await sw.get('/moments/')).body, '<title>Moments, edited</title>');
  sw.network.files.set('/moments/', page('Moments, edited twice'));
  const reloaded = await sw.get('/moments/', { mode: 'navigate' });
  assert.equal(reloaded.body, '<title>Moments, edited twice</title>');
});

test('a page opened while it is still fetched ahead is asked for once', async () => {
  const sw = worker();
  sw.network.files.set('/moments/', page('Moments'));
  /** Opens an address while the same one is on its way, and says how often it was asked for. */
  const during = async (path, options) => {
    let arrive;
    sw.network.line = new Promise((resolve) => (arrive = resolve));
    sw.network.fetched.length = 0;
    const ahead = sw.get(path, { mode: 'no-cors' });
    await new Promise(setImmediate);
    const opened = sw.get(path + '?q=sky', options);
    await new Promise(setImmediate);
    arrive();
    await ahead;
    return { ...(await opened), asked: sw.network.fetched.length };
  };
  const { body, asked } = await during('/moments/');
  assert.deepEqual([body, asked], ['<title>Moments</title>', 1]);
  // What is not kept is asked for anew, and so is a page that the browser itself opens.
  assert.equal((await during('/missing/')).asked, 2);
  sw.clock.now += 61_000;
  assert.equal((await during('/moments/', { mode: 'navigate' })).asked, 2);
  // A page that never comes leaves the copy of an earlier visit.
  sw.clock.now += 61_000;
  sw.network.online = false;
  assert.equal((await during('/moments/')).body, '<title>Moments</title>');
});

test('a first visit is kept from what the page loaded before the worker took it over', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  sw.network.files.set('/', page('Home'));
  sw.network.files.set('/about/', page('About'));
  sw.network.files.set('/assets/home-abc.js', { body: 'code', type: 'text/javascript' });
  sw.network.files.set('/images/summer-sky.webp', { body: 'sky', type: 'image/webp' });
  await sw.lifecycle();
  const loaded = {
    type: 'keep',
    page: site + '/?from=share',
    files: [
      site + '/assets/home-abc.js',
      site + '/images/summer-sky.webp',
      site + '/about/',
      site + '/assets/gone-123.js',
      'https://giscus.app/client.js',
      site + '/feed.xml',
      'http://[',
      42,
    ],
  };
  await sw.message(loaded);
  // The pages of links in view were fetched ahead.
  assert.deepEqual(sw.kept('alicia-pages-v1'), [site + '/', site + '/about/']);
  assert.deepEqual(sw.kept('alicia-assets-v1'), [site + '/assets/home-abc.js']);
  assert.deepEqual(sw.kept('alicia-files-v1'), [
    site + '/offline.html',
    site + '/images/summer-sky.webp',
  ]);
  // Only what is not kept yet is fetched again, and other messages are ignored.
  sw.network.fetched.length = 0;
  await sw.message(loaded);
  await sw.message({ type: 'keep' });
  await sw.message('hello');
  assert.deepEqual(sw.network.fetched, [site + '/assets/gone-123.js']);
  sw.network.online = false;
  assert.equal((await sw.get('/', { mode: 'navigate' })).body, '<title>Home</title>');
  assert.equal((await sw.get('/images/summer-sky.webp')).body, 'sky');
});

test('other sites, other methods and partial requests are left to the browser', async () => {
  const sw = worker();
  assert.equal(await sw.get('https://giscus.app/client.js'), 'browser');
  assert.equal(await sw.get('/blog/', { mode: 'navigate', method: 'POST' }), 'browser');
  assert.equal(await sw.get('/assets/video.mp4', { headers: { range: 'bytes=0-' } }), 'browser');
  assert.equal(await sw.get('/feed.xml'), 'browser');
});

test('what /api/ answers is never kept, not even as a page', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  await sw.lifecycle();
  assert.equal(await sw.get('/api/me'), 'browser');
  const letter = '/api/private/files/0123456789abcdef.html';
  sw.network.files.set(letter, page('Letter'));
  assert.equal((await sw.get(letter, { mode: 'navigate' })).body, '<title>Letter</title>');
  assert.deepEqual(sw.kept('alicia-pages-v1'), []);
  sw.network.online = false;
  assert.equal((await sw.get(letter, { mode: 'navigate' })).body, '<title>Offline</title>');
});

test('the browser asks for a page once, above all for one that signs someone in', async () => {
  const sw = worker();
  await sw.lifecycle();
  sw.network.fetched.length = 0;
  for (const path of ['/api/auth/callback?code=once', '/blog/moments/']) {
    const preload = new Response('here already', { status: 200 });
    assert.equal((await sw.get(path, { mode: 'navigate', preload })).body, 'here already');
  }
  assert.deepEqual(sw.network.fetched, []);
});

test('a full cache lets its oldest copies go', async () => {
  const sw = worker();
  for (let i = 0; i < 53; i++) {
    sw.network.files.set(`/blog/post-${i}/`, page(`Post ${i}`));
    await sw.get(`/blog/post-${i}/`, { mode: 'navigate' });
  }
  const kept = sw.kept('alicia-pages-v1');
  assert.equal(kept.length, 50);
  assert.equal(kept[0], site + '/blog/post-3/');
  assert.equal(kept.at(-1), site + '/blog/post-52/');
});

test('the offline note outlasts any number of files', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  await sw.lifecycle();
  for (let i = 0; i < 163; i++) {
    sw.network.files.set(`/images/${i}.webp`, { body: `Image ${i}`, type: 'image/webp' });
    await sw.get(`/images/${i}.webp`);
  }
  const kept = sw.kept('alicia-files-v1');
  assert.equal(kept.length, 161);
  assert.deepEqual(kept.slice(0, 2), [site + '/offline.html', site + '/images/3.webp']);
});

test('the worker changes with the offline note, so that readers get the new one', () => {
  const edition = createHash('sha256').update(read('public/offline.html')).digest('hex');
  assert.equal(
    read('public/sw.js').match(/const offlineEdition = '(\w+)';/)[1],
    edition.slice(0, 8),
    'public/offline.html has changed: name its new edition in public/sw.js',
  );
});

test('a new version clears the caches of the old one, and the offline note reads the same pages', async () => {
  const sw = worker();
  sw.network.files.set('/offline.html', page('Offline'));
  sw.stores.set('alicia-pages-v0', new Map([[site + '/old/', 'old']]));
  sw.stores.set('other-app', new Map());
  await sw.lifecycle();
  assert.deepEqual([...sw.stores.keys()].sort(), ['alicia-files-v1', 'other-app']);
  const version = read('public/sw.js').match(/const version = '(v\d+)';/)[1];
  assert.match(
    read('public/offline.html'),
    new RegExp(`caches\\.open\\('alicia-pages-${version}'\\)`),
  );
});

test('a side site keeps shared fonts from the homepage for reading offline, and nothing else there', async () => {
  const blog = 'https://blog.nymphilia.com';
  const sw = worker(blog);
  const latin = site + '/fonts/noto-sans-sc/latin.woff2';
  const serif = site + '/fonts/noto-serif-sc/100.woff2';
  sw.network.files.set('/offline.html', page('Offline'));
  sw.network.files.set(latin, { body: 'latin-font', type: 'font/woff2' });
  sw.network.files.set(serif, { body: 'serif-font', type: 'font/woff2' });
  await sw.lifecycle();

  // Fetched directly, and also kept from a first visit's resource list.
  assert.equal((await sw.get(latin)).body, 'latin-font');
  await sw.message({
    type: 'keep',
    page: blog + '/moments/',
    files: [serif, site + '/images/summer-sky.webp', 'https://giscus.app/client.js'],
  });
  assert.deepEqual(sw.kept('alicia-files-v1'), [blog + '/offline.html', latin, serif]);
  // Non-font paths on the homepage and third-party sites are still left to the browser.
  assert.equal(await sw.get(site + '/images/summer-sky.webp'), 'browser');
  assert.equal(await sw.get('https://giscus.app/client.js'), 'browser');
  sw.network.online = false;
  assert.equal((await sw.get(latin)).body, 'latin-font');
  assert.equal((await sw.get(serif)).body, 'serif-font');
});

test('search asks for the latest index and uses the last copy offline', async () => {
  const sw = worker();
  const path = '/search.json';
  for (const body of ['{"blog":[]}', '{"wiki":[]}']) {
    sw.network.files.set(path, { type: 'application/json', body });
    assert.equal((await sw.get(path)).body, body);
  }
  sw.network.online = false;
  assert.equal((await sw.get(path)).body, '{"wiki":[]}');
});
