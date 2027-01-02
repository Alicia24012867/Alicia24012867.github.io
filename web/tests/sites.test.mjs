import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { movedPage, movedPlugin } from '../scripts/content/moved.mjs';
import { moduleOn } from './site.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const pages = ['sites/blog/pages/admin/[...index].astro', 'src/layouts/Page.astro'];
const scriptIn = (html) => html.match(/<script(?: is:inline)?>([\s\S]*?)<\/script>/)[1];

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

test('each site has short addresses for its own documents, and whole ones for the others’', async (t) => {
  const addressesOn = async (site) => {
    const urls = await moduleOn(t, site, '/src/content/urls.ts');
    return [
      urls.articlePath('blog', 'moments'),
      urls.articlePath('notes', 'source/a note'),
      urls.listingUrl('notes'),
      urls.articlePath('docs', 'summaries/maths'),
      urls.absoluteUrl('/'),
    ];
  };
  const [blog, wiki] = ['https://blog.nymphilia.com/', 'https://wiki.nymphilia.com/'];
  const note = 'source/a%20note/';
  const docs = 'https://docs.nymphilia.com/';
  const maths = docs + 'summaries/maths/';
  assert.deepEqual(await addressesOn('home'), [
    blog + 'moments/',
    wiki + note,
    wiki,
    maths,
    'https://nymphilia.com/',
  ]);
  assert.deepEqual(await addressesOn('blog'), ['/moments/', wiki + note, wiki, maths, blog]);
  assert.deepEqual(await addressesOn('wiki'), [blog + 'moments/', '/' + note, '/', maths, wiki]);
  assert.deepEqual(await addressesOn('docs'), [
    blog + 'moments/',
    wiki + note,
    wiki,
    '/summaries/maths/',
    docs,
  ]);
});

test('every page names its script from the root, where a document’s page finds it too', () => {
  // Astro resolves these imports and emits root-relative URLs, checked in verify-build.
  for (const source of [
    'src/layouts/Page.astro',
    'sites/blog/Blog.astro',
    'sites/wiki/Wiki.astro',
  ]) {
    const [, script] = read(source).match(/<script src="([^"]+)"><\/script>/);
    assert.ok(existsSync(new URL(script, new URL('../' + source, import.meta.url))), source);
  }
});

test('every page opens in the theme last chosen on any of the sites', () => {
  const themeOf = (page, cookie, kept) => {
    const dataset = {};
    vm.runInNewContext(scriptIn(read(page)), {
      document: { cookie, documentElement: { dataset, setAttribute() {} } },
      localStorage: { getItem: (key) => (key === 'alicia-sky-theme' ? kept : null) },
    });
    return dataset.theme;
  };
  for (const page of [...pages, 'public/offline.html']) {
    assert.equal(themeOf(page, '', null), 'day', page);
    assert.equal(themeOf(page, '', 'night'), 'night', `${page}: chosen before there were others`);
    assert.equal(themeOf(page, 'a=b; alicia-sky-theme=night', null), 'night', page);
    assert.equal(themeOf(page, 'alicia-sky-theme=day; a=b', 'night'), 'day', page);
  }
});

test('the check of the live sites needs no package, as its schedule installs none', () => {
  const imports = /^(?:import|export)\b(?:[^;']*\bfrom)?\s*'([^']+)'|\bimport\('([^']+)'\)/gm;
  const files = ['scripts/check-live.mjs'];
  for (const file of files)
    for (const [, still, dynamic] of read(file).matchAll(imports)) {
      const from = still ?? dynamic;
      if (!from.startsWith('.')) assert.match(from, /^node:/, file);
      else files.push(path.posix.join(path.posix.dirname(file), from));
    }
  assert.deepEqual(files, ['scripts/check-live.mjs', 'src/config/sites.mjs']);
});
