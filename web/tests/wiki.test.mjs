import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createServer } from 'vite';
import { movedPage, movedPlugin } from '../scripts/content/moved.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const scriptIn = (html) => html.match(/<script>([\s\S]*?)<\/script>/)[1];

test('an old address of a note sends its readers on, to the place they asked for', () => {
  const target = 'https://wiki.nymphilia.com/source/ta_timestep_control/';
  const page = movedPage(target);
  let went;
  const location = { search: '?q=lte', hash: '#步长', replace: (address) => (went = address) };
  vm.runInNewContext(scriptIn(page), { location });
  assert.equal(went, target + '?q=lte#步长');
  // Search engines, and browsers without scripts, are told as well.
  assert.ok(page.includes(`<link rel="canonical" href="${target}" />`));
  assert.ok(page.includes(`content="0; url=${target}"`));
  assert.ok(page.includes(`<a href="${target}">`));
  assert.doesNotMatch(movedPage('https://wiki.invalid/"></script><b>/'), /<b>|"><\/script><b/);
});

test('each public note leaves a page at its old address, and a locked one leaves none', () => {
  const files = new Map();
  const articles = [{ slug: 'source/中文 note' }, { slug: 'secret', locked: true }];
  movedPlugin(
    { readCatalog: () => ({ articles }) },
    { from: '/notes/', to: 'https://wiki.invalid/' },
  ).generateBundle.call({ emitFile: ({ fileName, source }) => files.set(fileName, source) });
  assert.deepEqual(
    [...files.keys()],
    ['notes/index.html', 'notes/source/中文 note/index.html'],
    'The file names are as they were, not encoded',
  );
  assert.match(files.get('notes/index.html'), /"https:\/\/wiki\.invalid\/"/);
  assert.match(
    files.get('notes/source/中文 note/index.html'),
    /"https:\/\/wiki\.invalid\/source\/%E4%B8%AD%E6%96%87%20note\/"/,
  );
});

test('each site has short addresses for its own documents, and whole ones for the other’s', async (t) => {
  const addressesIn = async (site) => {
    const server = await createServer({
      configFile: false,
      logLevel: 'silent',
      define: site && { 'import.meta.env.VITE_SITE': JSON.stringify(site) },
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    t.after(() => server.close());
    const { articlePath, listingUrl, slugFromLocation } =
      await server.ssrLoadModule('/src/content/urls.ts');
    return {
      post: articlePath('blog', 'moments'),
      note: articlePath('notes', 'source/a note'),
      notes: listingUrl('notes'),
      slug: slugFromLocation('notes', { pathname: '/source/a%20note/', search: '' }),
    };
  };
  assert.deepEqual(await addressesIn('wiki'), {
    post: 'https://nymphilia.com/blog/moments/',
    note: '/source/a%20note/',
    notes: '/',
    slug: 'source/a note',
  });
  const { post, note, notes } = await addressesIn();
  assert.deepEqual(
    [post, note, notes],
    [
      '/blog/moments/',
      'https://wiki.nymphilia.com/source/a%20note/',
      'https://wiki.nymphilia.com/',
    ],
  );
});

test('every page opens in the theme last chosen on either site', () => {
  const themeOf = (page, cookie, kept) => {
    const dataset = {};
    vm.runInNewContext(scriptIn(read(page)), {
      document: { cookie, documentElement: { dataset, setAttribute() {} } },
      localStorage: { getItem: (key) => (key === 'alicia-sky-theme' ? kept : null) },
    });
    return dataset.theme;
  };
  for (const page of [
    'index.html',
    'about/index.html',
    'admin/index.html',
    'blog/index.html',
    'desk/index.html',
    'guestbook/index.html',
    'sky/index.html',
    '404.html',
    'public/offline.html',
    'wiki/index.html',
  ]) {
    assert.equal(themeOf(page, '', null), 'day', page);
    assert.equal(themeOf(page, '', 'night'), 'night', `${page}: chosen before there were two`);
    assert.equal(themeOf(page, 'a=b; alicia-sky-theme=night', null), 'night', page);
    assert.equal(themeOf(page, 'alicia-sky-theme=day; a=b', 'night'), 'day', page);
  }
});
