import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createServer } from 'vite';
import { articlesPlugin } from '../scripts/content/plugin.mjs';

test('an absent content folder loads empty and refreshes when files are added or removed', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-empty-content-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, 'content/notes');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [
      articlesPlugin({
        collection: 'notes',
        directory: 'content/notes',
        moduleId: 'virtual:notes',
      }),
    ],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    assert.match((await server.transformRequest('virtual:notes')).code, /const articles = \[\]/);
    mkdirSync(directory, { recursive: true });
    const file = path.join(directory, 'note.md');
    writeFileSync(file, '# Authored note\n\nUnique body.');
    server.watcher.emit('add', file);
    assert.match((await server.transformRequest('virtual:notes')).code, /Authored note/);
    assert.match((await server.transformRequest('virtual:notes/entry/note')).code, /Unique body/);
    assert.match((await server.transformRequest('virtual:notes/search')).code, /Unique body/);
    rmSync(directory, { recursive: true });
    server.watcher.emit('unlink', file);
    assert.match((await server.transformRequest('virtual:notes')).code, /const articles = \[\]/);
    assert.doesNotMatch(
      (await server.transformRequest('virtual:notes/search')).code,
      /Unique body/,
    );
    await assert.rejects(server.transformRequest('virtual:notes/entry/note'), /Unknown article/);
  } finally {
    await server.close();
  }
});

test('Vite development mode transforms the virtual catalog without treating directories as imports', async (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'alicia-vite-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'content/blog'), { recursive: true });
  writeFileSync(path.join(root, 'content/blog', 'note.md'), '# Dev preview\n\nHello.');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [articlesPlugin()],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const result = await server.transformRequest('virtual:articles');
    assert.match(result.code, /Dev preview/);
    assert.match(result.code, /export default articles/);
  } finally {
    await server.close();
  }
});

test('Notes and Blog stay isolated while note links and math compile within Notes', async (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'alicia-notes-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'content/blog'), { recursive: true });
  mkdirSync(path.join(root, 'content/notes/formulas'), { recursive: true });
  writeFileSync(path.join(root, 'content/blog', 'blog-only.md'), '# Blog exclusive');
  writeFileSync(
    path.join(root, 'content/notes/formulas', 'first.md'),
    '# Notes exclusive\n\n[Math](second.md)',
  );
  writeFileSync(path.join(root, 'content/notes/formulas', 'second.md'), '# Math note\n\n$x^2$');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [
      articlesPlugin(),
      articlesPlugin({
        collection: 'notes',
        directory: 'content/notes',
        moduleId: 'virtual:notes',
      }),
    ],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const blog = await server.transformRequest('virtual:articles');
    const notes = await server.transformRequest('virtual:notes');
    assert.match(blog.code, /Blog exclusive/);
    assert.doesNotMatch(blog.code, /Notes exclusive/);
    assert.match(notes.code, /Notes exclusive/);
    assert.doesNotMatch(notes.code, /Blog exclusive/);
    assert.doesNotMatch(notes.code, /<p>|<span|katex/);
    const first = await server.transformRequest('virtual:notes/entry/formulas%2Ffirst');
    const second = await server.transformRequest('virtual:notes/entry/formulas%2Fsecond');
    assert.match(first.code, /\/formulas\/second\//);
    assert.match(second.code, /katex/);
    assert.doesNotMatch(first.code, /katex/);
  } finally {
    await server.close();
  }
});

test('watched edits refresh section metadata, lazy bodies and search text', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-lazy-edit-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, 'content/blog');
  mkdirSync(directory, { recursive: true });
  const file = path.join(directory, 'note.md');
  writeFileSync(file, '---\ndescription: Fixed summary\n---\n# Title\n\nBefore edit.');
  const plugin = articlesPlugin();
  const server = await createServer({
    root,
    configFile: false,
    plugins: [plugin],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const listing = await server.transformRequest('virtual:articles');
    assert.doesNotMatch(listing.code, /Before edit/);
    assert.match(
      (await server.transformRequest('virtual:articles/entry/note')).code,
      /Before edit/,
    );
    writeFileSync(
      file,
      '---\nsection: 读书笔记\ndescription: Fixed summary\n---\n# Title\n\nAfter edit.',
    );
    server.watcher.emit('change', file);
    assert.match((await server.transformRequest('virtual:articles')).code, /"section":"读书笔记"/);
    assert.match((await server.transformRequest('virtual:articles/entry/note')).code, /After edit/);
    assert.match((await server.transformRequest('virtual:articles/search')).code, /After edit/);
    await assert.rejects(
      server.transformRequest('virtual:articles/entry/missing'),
      /Unknown article/,
    );
    const added = path.join(directory, 'added.md');
    writeFileSync(added, '---\nsection: AI Research\n---\n# Added document\n\n[Original](note.md)');
    writeFileSync(file, '# Revised original\n\n[Added](added.md)');
    server.watcher.emit('add', added);
    server.watcher.emit('change', file);
    const updatedListing = (await server.transformRequest('virtual:articles')).code;
    assert.match(updatedListing, /Added document/);
    assert.match(updatedListing, /Revised original/);
    assert.match(updatedListing, /"section":"AI Research"/);
    assert.doesNotMatch(updatedListing, /读书笔记/);
    const revised = (await server.transformRequest('virtual:articles/entry/note')).code;
    assert.match(revised, /href=\\"\/added\/\\"/);
    assert.match(revised, /backlinks.*added/);
    rmSync(added);
    writeFileSync(file, '# Original without link');
    server.watcher.emit('unlink', added);
    server.watcher.emit('change', file);
    assert.doesNotMatch(
      (await server.transformRequest('virtual:articles')).code,
      /Added document|AI Research/,
    );
    await assert.rejects(
      server.transformRequest('virtual:articles/entry/added'),
      /Unknown article/,
    );
  } finally {
    await server.close();
  }
});

test('listing entries expose their static address and card when sharing is enabled', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-share-meta-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'content/blog'), { recursive: true });
  mkdirSync(path.join(root, 'public/images'), { recursive: true });
  writeFileSync(path.join(root, 'public/images/summer-sky.webp'), 'sky bytes');
  writeFileSync(path.join(root, 'content/blog/post.md'), '---\ntitle: Card post\n---\n\nBody');
  const listing = async (plugin) => {
    const server = await createServer({
      root,
      configFile: false,
      plugins: [plugin],
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    t.after(() => server.close());
    return (await server.transformRequest('virtual:articles')).code;
  };
  const shared = await listing(articlesPlugin({ share: true }));
  assert.match(
    shared,
    /"share":\{"path":"\/post\/","image":"\/images\/share\/blog\/post\.[0-9a-f]{10}\.jpg"\}/,
  );
  assert.doesNotMatch(shared, /ALICIA_ARTICLE_ASSET|begin edit/);
  assert.doesNotMatch(await listing(articlesPlugin()), /"share"/);
});

test('the latest-post module carries only the newest published document', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-latest-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const blog = path.join(root, 'content/blog');
  mkdirSync(path.join(blog, '2026'), { recursive: true });
  const post = (file, front) => writeFileSync(path.join(blog, file), `---\n${front}\n---\n\nBody`);
  post('older.md', 'title: Older\ndate: 2026-09-01\npin: true');
  post('2026/newest.md', 'title: Newest post\ndate: 2026-10-03');
  post('draft.md', 'title: Draft\ndate: 2026-12-01\ndraft: true');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [articlesPlugin()],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const latest = async () => {
    const { code } = await server.transformRequest('virtual:articles/latest');
    return JSON.parse(code.match(/export default (.*);/)[1]);
  };
  assert.deepEqual(await latest(), {
    slug: '2026/newest',
    title: 'Newest post',
    date: '2026-10-03',
  });
  rmSync(blog, { recursive: true });
  server.watcher.emit('unlink', path.join(blog, '2026/newest.md'));
  assert.equal(await latest(), null);
});

test('the home page lists the newest published documents by title and day', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-recent-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const blog = path.join(root, 'content/blog');
  mkdirSync(path.join(blog, '2026'), { recursive: true });
  const post = (file, front, body = 'Body text') =>
    writeFileSync(path.join(blog, file), `---\n${front}\n---\n\n${body}`);
  post('pinned.md', 'title: Pinned\ndate: 2026-08-01\npin: true');
  post('2026/newest.md', 'title: Newest\ndate: 2026-10-03\nsection: life\ndescription: A summary.');
  post('second.md', 'title: Second\ndate: 2026-09-20\nsection: learning', 'word '.repeat(900));
  post('third.md', 'title: Third\ndate: 2026-09-01');
  post('older.md', 'title: Older\ndate: 2026-07-01');
  post('oldest.md', 'title: Oldest\ndate: 2026-06-01');
  post('draft.md', 'title: Draft\ndate: 2026-12-01\ndraft: true');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [articlesPlugin()],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const recent = async () => {
    const { code } = await server.transformRequest('virtual:articles/recent');
    return JSON.parse(code.match(/export default (.*);/)[1]);
  };
  const listed = await recent();
  assert.deepEqual(listed[0], {
    slug: '2026/newest',
    title: 'Newest',
    date: '2026-10-03',
  });
  // Five of them; a pinned post stays first in the list of posts, not among the newest.
  assert.deepEqual(
    listed.map(({ title }) => title),
    ['Newest', 'Second', 'Third', 'Pinned', 'Older'],
  );
  rmSync(blog, { recursive: true });
  server.watcher.emit('unlink', path.join(blog, '2026/newest.md'));
  assert.deepEqual(await recent(), []);
});

test('the titles module lists each published document by slug and title only', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-titles-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const notes = path.join(root, 'content/notes');
  mkdirSync(path.join(notes, 'source'), { recursive: true });
  const note = (file, front, body = 'Private body text') =>
    writeFileSync(path.join(notes, file), `---\n${front}\n---\n\n${body}`);
  note('source/steps.md', 'title: Timestep control');
  note('draft.md', 'title: Unfinished\ndraft: true');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [
      articlesPlugin({
        collection: 'notes',
        moduleId: 'virtual:notes',
        directory: 'content/notes',
      }),
    ],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { code } = await server.transformRequest('virtual:notes/titles');
  assert.deepEqual(JSON.parse(code.match(/export default (.*);/)[1]), [
    ['source/steps', 'Timestep control'],
  ]);
  assert.doesNotMatch(code, /Private body|Unfinished/);
});
