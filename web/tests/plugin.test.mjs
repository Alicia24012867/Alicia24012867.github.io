import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { build, createServer, preview } from 'vite';
import { articlesPlugin } from '../scripts/content/plugin.mjs';
import { notFoundPlugin } from '../scripts/not-found.mjs';

test('an absent content folder loads empty and refreshes when files are added or removed', async (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-empty-content-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, 'content/notes');
  const server = await createServer({
    root,
    configFile: false,
    plugins: [
      articlesPlugin({
        directory: 'content/notes',
        moduleId: 'virtual:notes',
        basePath: '/notes/',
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
        directory: 'content/notes',
        moduleId: 'virtual:notes',
        basePath: '/notes/',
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
    assert.match(first.code, /\/notes\/formulas\/second\//);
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
    assert.match(revised, /\/blog\/added\//);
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

for (const mode of ['development', 'preview']) {
  test(`${mode} serves unknown paths with the custom 404 and preserves real pages`, async (t) => {
    const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'alicia-404-test-')));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    for (const directory of ['blog', 'notes', 'public/images'])
      mkdirSync(path.join(root, directory), { recursive: true });
    for (const file of ['index.html', 'blog/index.html', 'notes/index.html'])
      writeFileSync(path.join(root, file), `<html><head></head><body>${file}</body></html>`);
    writeFileSync(
      path.join(root, 'public/images/sky.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"/>',
    );
    writeFileSync(
      path.join(root, '404.html'),
      '<html><head><title>Page not found</title></head><body><h1>404</h1><img src="%BASE_URL%images/sky.svg"><a href="/">Home</a><a href="/blog/">Blog</a><a href="/notes/">Notes</a></body></html>',
    );
    let transforms = 0;
    const config = {
      root,
      configFile: false,
      appType: 'mpa',
      base: '/',
      logLevel: 'silent',
      plugins: [
        notFoundPlugin(),
        {
          name: 'count-html-transforms',
          transformIndexHtml(html, context) {
            if (context.path === '/404.html') transforms++;
            return html;
          },
        },
      ],
    };
    let httpServer;
    let close;
    if (mode === 'development') {
      const server = await createServer({
        ...config,
        server: { host: '127.0.0.1', port: 0, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      await server.listen();
      httpServer = server.httpServer;
      close = () => server.close();
    } else {
      await build({
        ...config,
        build: {
          rolldownOptions: {
            input: ['index.html', 'blog/index.html', 'notes/index.html', '404.html'].map((file) =>
              path.join(root, file),
            ),
          },
        },
      });
      const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
      httpServer = server.httpServer;
      close = () => new Promise((resolve) => httpServer.close(resolve));
    }
    t.after(close);
    const origin = `http://127.0.0.1:${httpServer.address().port}`;
    const templatePath = path.join(root, mode === 'preview' ? 'dist/404.html' : '404.html');
    let reads = 0;
    let failNextRead = false;
    transforms = 0;
    const readFile = fs.readFile;
    t.mock.method(fs, 'readFile', (...args) => {
      if (args[0] === templatePath) {
        reads++;
        if (failNextRead) {
          failNextRead = false;
          return Promise.reject(new Error('Temporary template read failure'));
        }
      }
      return readFile(...args);
    });
    const head = await fetch(`${origin}/missing/deep/`, { method: 'HEAD' });
    assert.equal(head.status, 404);
    assert.equal(await head.text(), '');
    assert.equal(reads, 0, 'HEAD does not read the template');
    assert.equal(transforms, 0, 'HEAD does not transform HTML');
    const missing = [
      '/typo',
      '/missing/',
      '/blog/missing',
      '/notes/deep/missing/?post=example&q=GPU',
      '/nested/missing.html',
      '/%E4%B8%8D%E5%AD%98%E5%9C%A8/',
    ];
    const responses = await Promise.all(
      missing.map((pathname) => fetch(origin + pathname, { headers: { Accept: 'text/html' } })),
    );
    for (const [index, response] of responses.entries()) {
      const pathname = missing[index];
      assert.equal(response.status, 404, pathname);
      assert.equal(response.redirected, false, pathname);
      assert.match(response.headers.get('content-type'), /text\/html/);
      const html = await response.text();
      assert.match(html, /<h1>404<\/h1>/);
      assert.match(html, /src="\/images\/sky.svg"/);
      for (const target of ['/', '/blog/', '/notes/']) assert.ok(html.includes(`href="${target}"`));
    }
    const repeat = await fetch(`${origin}/missing/`);
    assert.equal(repeat.status, 404);
    await repeat.text();
    assert.equal(reads, 1, 'concurrent and repeated misses share one template read');
    assert.equal(transforms, mode === 'development' ? 1 : 0);

    const html = await readFile(templatePath, 'utf8');
    writeFileSync(templatePath, `${html}<!-- edited -->`);
    const edited = await fetch(`${origin}/missing/`);
    assert.equal(edited.status, 404);
    assert.match(await edited.text(), /<!-- edited -->/);
    assert.equal(reads, 2, 'development edits and preview rebuilds invalidate the cache');
    assert.equal(transforms, mode === 'development' ? 2 : 0);

    const previous = await fs.stat(templatePath);
    writeFileSync(templatePath, `${html}<!-- latest -->`);
    await fs.utimes(templatePath, previous.atime, new Date(previous.mtimeMs + 1000));
    const sameSizeEdit = await fetch(`${origin}/missing/`);
    assert.equal(sameSizeEdit.status, 404);
    assert.match(await sameSizeEdit.text(), /<!-- latest -->/);
    assert.equal(reads, 3, 'same-size edits also invalidate the cache');

    writeFileSync(templatePath, `${html}<!-- recovered -->`);
    failNextRead = true;
    const failed = await fetch(`${origin}/missing/`);
    assert.equal(failed.status, 500);
    await failed.text();
    const recovered = await fetch(`${origin}/missing/`);
    assert.equal(recovered.status, 404);
    assert.match(await recovered.text(), /<!-- recovered -->/);
    assert.equal(reads, 5, 'a rejected template read can be retried');
    for (const pathname of ['/', '/blog/', '/notes/', '/notes/?post=missing', '/404.html']) {
      const response = await fetch(origin + pathname);
      assert.equal(response.status, 200, pathname);
      assert.match(await response.text(), /<html>/);
    }
    const asset = await fetch(`${origin}/images/sky.svg`);
    assert.equal(asset.status, 200);
    assert.match(await asset.text(), /<svg/);
    const data = await fetch(`${origin}/missing.json`, { headers: { Accept: 'application/json' } });
    assert.equal(data.status, 404);
    assert.doesNotMatch(await data.text(), /<h1>404/);
    const post = await fetch(`${origin}/missing/`, { method: 'POST' });
    assert.equal(post.status, 404);
    assert.doesNotMatch(await post.text(), /<h1>404/);
  });
}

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
    /"share":\{"path":"\/blog\/post\/","image":"\/images\/share\/blog\/post\.[0-9a-f]{10}\.jpg"\}/,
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
    title: 'Newest post',
    date: '2026-10-03',
    path: '/blog/2026/newest/',
  });
  rmSync(blog, { recursive: true });
  server.watcher.emit('unlink', path.join(blog, '2026/newest.md'));
  assert.equal(await latest(), null);
});

test('the home page lists the three newest published documents, each with its few words', async (t) => {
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
  const [newest, second, third, ...rest] = await recent();
  assert.deepEqual(newest, {
    title: 'Newest',
    date: '2026-10-03',
    path: '/blog/2026/newest/',
    section: 'Life',
    description: 'A summary.',
    readingMinutes: 1,
  });
  assert.equal(second.section, 'Learning');
  assert.ok(second.readingMinutes > 1);
  // A pinned post stays first in the list of posts, not among the newest.
  assert.equal(third.title, 'Third');
  assert.deepEqual(rest, []);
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
        moduleId: 'virtual:notes',
        directory: 'content/notes',
        basePath: '/notes/',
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
