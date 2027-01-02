// Keeps the pages a reader opens, and what they need, to read again without a connection.
// Pages come from the network first, so a connection shows the latest site; only a page that was
// fetched a moment ago, as its link came into view, opens from the copy.
// To retire the worker, see "Reading offline" in the README.

const version = 'v1';
const names = {
  pages: `alicia-pages-${version}`,
  assets: `alicia-assets-${version}`,
  files: `alicia-files-${version}`,
};
// The oldest kept copies go first once a cache holds more than this.
const limits = { [names.pages]: 50, [names.assets]: 400, [names.files]: 160 };
const offlinePage = '/offline.html';
// That page is fetched as the worker is installed, which happens anew when this file changes:
// the beginning of the page's SHA-256 stands here, so that a new edition reaches everyone.
const offlineEdition = '13bf7716';
// Fonts live once on the homepage's site and are shared by the blog and wiki (scripts/site-files.mjs).
const sharedFontOrigin = 'https://nymphilia.com';
const isSharedFont = (url) => url.origin === sharedFontOrigin && url.pathname.startsWith('/fonts/');

// What the search knows of all four sites.
const searchIndex = '/search.json';

const namesPage = ({ pathname }) => pathname.endsWith('/') && !pathname.startsWith('/api/');

/** Where the copy of an address is kept, if it is kept at all. */
function placeOf(url, isPage) {
  if (isSharedFont(url)) return isPage ? undefined : { name: names.files, key: url.href };
  // What /api/ answers depends on who asks, and signing in passes through it: never kept.
  if (url.pathname.startsWith('/api/')) return;
  // Filters in the query string do not make another page.
  if (isPage) return { name: names.pages, key: url.origin + url.pathname };
  if (url.pathname.startsWith('/assets/')) return { name: names.assets, key: url.href };
  if (/^\/(fonts|images)\//.test(url.pathname) || url.pathname === '/favicon.svg')
    return { name: names.files, key: url.href };
  if (url.pathname === searchIndex) return { name: names.files, key: url.href };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(names.files)
      .then((cache) => cache.add(new Request(offlinePage, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const current = new Set(Object.values(names));
      for (const name of await caches.keys())
        if (name.startsWith('alicia-') && !current.has(name)) await caches.delete(name);
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

/** Only whole answers from this site (or its shared fonts); a page must be HTML. */
const keepable = (response, { name }) =>
  response.ok &&
  (response.type === 'basic' || (name === names.files && response.type === 'cors')) &&
  (name !== names.pages || !!response.headers.get('content-type')?.includes('text/html'));

const keptCopy = ({ name, key }) => caches.match(key, { cacheName: name });

/** When the pages kept since the worker woke were fetched, by their addresses. */
const fetchedAt = new Map();
const justNow = 60_000;

async function store({ name, key }, response) {
  const cache = await caches.open(name);
  await cache.put(key, response);
  if (name === names.pages) fetchedAt.set(key, Date.now());
  // Whatever else goes, the offline page stays.
  const keys = (await cache.keys()).filter(({ url }) => new URL(url).pathname !== offlinePage);
  const over = Math.max(0, keys.length - limits[name]);
  await Promise.all(keys.slice(0, over).map((old) => cache.delete(old)));
}

/** Pages on their way here to be kept, by the addresses of their copies. */
const coming = new Map();

/** A page from the network, kept for later; without a connection, the kept copy or a note. */
async function page(event, place) {
  // The router asks once more for a page that it had fetched ahead, often while it still comes.
  // A reload is never answered so.
  if (place && event.request.mode !== 'navigate') {
    await coming.get(place.key);
    const kept = Date.now() - (fetchedAt.get(place.key) ?? 0) < justNow && (await keptCopy(place));
    if (kept) return kept;
  }
  const answer = (async () => (await event.preloadResponse) ?? fetch(event.request))();
  if (place) {
    const stored = answer
      .then((response) => keepable(response, place) && store(place, response.clone()))
      .catch(() => {})
      .finally(() => coming.get(place.key) === stored && coming.delete(place.key));
    coming.set(place.key, stored);
    event.waitUntil(stored);
  }
  try {
    return await answer;
  } catch {
    return (
      (place && (await keptCopy(place))) ??
      (await caches.match(offlinePage, { cacheName: names.files })) ??
      Response.error()
    );
  }
}

/** The search finds what is new at once: a fresh copy, and without a connection the kept one. */
async function latest(event, place) {
  try {
    const response = await fetch(event.request);
    if (keepable(response, place)) event.waitUntil(store(place, response.clone()));
    return response;
  } catch {
    return (await keptCopy(place)) ?? Response.error();
  }
}

/** Built files never change under the same name: a kept copy is always right. */
async function built(event, place) {
  const kept = await keptCopy(place);
  if (kept) return kept;
  const response = await fetch(event.request);
  if (keepable(response, place)) event.waitUntil(store(place, response.clone()));
  return response;
}

/** Fonts and pictures may change under the same name: the kept copy now, a fresh one next time. */
async function file(event, place) {
  const kept = await keptCopy(place);
  const fresh = fetch(event.request).then((response) => {
    if (keepable(response, place)) event.waitUntil(store(place, response.clone()));
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  return kept ?? fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  // Comments, avatars and other sites are left to the browser, except the shared fonts.
  if (url.origin !== self.location.origin && !isSharedFont(url)) return;
  // The router fetches the next page without a browser navigation.
  const isPage = request.mode === 'navigate' || namesPage(url);
  const place = placeOf(url, isPage);
  // The browser has asked for a page before it asks the worker (navigation preload), so any page
  // left to it is asked for twice.
  if (isPage) event.respondWith(page(event, place));
  else if (!place) return;
  else if (place.name === names.assets) event.respondWith(built(event, place));
  else if (url.pathname === searchIndex) event.respondWith(latest(event, place));
  else event.respondWith(file(event, place));
});

/** An address on this site (or one of the shared fonts, when allowed), from a page's message. */
function onSite(address, allowSharedFont = false) {
  try {
    const url = new URL(address, self.location.href);
    if (url.origin === self.location.origin || (allowSharedFont && isSharedFont(url))) return url;
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * A first visit loads before the worker takes it over, so the page sends what it loaded, to be
 * kept as if the worker had fetched it. Most of it is still in the browser's own cache.
 */
async function keepLoaded(page, files) {
  const places = [page && placeOf(page, true), ...files.map((url) => placeOf(url, namesPage(url)))];
  for (const place of places.filter(Boolean).slice(0, 120)) {
    if (await keptCopy(place)) continue;
    try {
      const response = await fetch(place.key);
      if (keepable(response, place)) await store(place, response);
    } catch {
      // Whatever cannot be fetched now is kept the next time it is used.
    }
  }
}

self.addEventListener('message', (event) => {
  const { type, page, files } = event.data ?? {};
  if (type !== 'keep' || typeof page !== 'string' || !Array.isArray(files)) return;
  const addresses = files.filter((file) => typeof file === 'string');
  event.waitUntil(
    keepLoaded(
      onSite(page),
      addresses.map((address) => onSite(address, true)).filter(Boolean),
    ),
  );
});
