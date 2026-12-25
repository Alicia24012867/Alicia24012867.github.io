import test from 'node:test';
import assert from 'node:assert/strict';
import {
  absoluteUrl,
  articlePath,
  articleUrl,
  listingUrl,
  queryFromSearch,
  slugFromLocation,
} from '../src/content/urls.ts';
import { contentPageMeta } from '../src/content/meta.ts';
import { addressOf, decodeSlug, encodeSlug, pageName } from '../src/config/sharing.mjs';

test('articles use their own static address while list filters stay in the query string', () => {
  // Posts and notes are on sites of their own, so the homepage names them by whole addresses.
  assert.equal(articlePath('blog', 'test'), 'https://blog.nymphilia.com/test/');
  assert.equal(
    articlePath('notes', 'nested/中文 note'),
    'https://wiki.nymphilia.com/nested/%E4%B8%AD%E6%96%87%20note/',
  );
  for (const collection of ['blog', 'notes']) {
    for (const query of ['stream', '站点记录', ' C++ & GPU? #1 / 100% ', '']) {
      const reader = new URL(
        articleUrl(collection, 'nested/中文 note', query),
        'https://nymphilia.com/',
      );
      assert.equal(reader.pathname, '/nested/%E4%B8%AD%E6%96%87%20note/');
      assert.equal(queryFromSearch(reader.search), query);
      assert.equal(reader.searchParams.has('post'), false);
      reader.hash = '#section-heading';
      const back = new URL(listingUrl(collection, queryFromSearch(reader.search)), reader);
      assert.equal(back.pathname, '/');
      assert.equal(queryFromSearch(back.search), query);
      assert.equal(back.hash, '');
      const next = new URL(
        articleUrl(collection, 'another', queryFromSearch(reader.search)),
        reader,
      );
      assert.equal(next.pathname, '/another/');
      assert.equal(queryFromSearch(next.search), query);
    }
  }
});

test('filters and sorting stay in the address without trusting external return URLs', () => {
  const blog = 'https://blog.nymphilia.com/';
  assert.equal(articleUrl('blog', 'test', '', 'oldest'), blog + 'test/?sort=oldest');
  assert.equal(listingUrl('blog', 'gpu'), blog + '?q=gpu');
  assert.equal(
    listingUrl('notes', queryFromSearch('?post=test&returnTo=https://external.invalid/')),
    'https://wiki.nymphilia.com/',
  );
  const query = 'https://external.invalid/?post=other#fragment';
  const kept = new URL(listingUrl('blog', query));
  assert.equal(kept.origin + '/', blog);
  assert.equal(kept.pathname, '/');
  assert.equal(queryFromSearch(kept.search), query);
  assert.equal(kept.hash, '');
});

test('the static path decides the document while ?post= links keep working', () => {
  const slugAt = (pathname, search = '') => slugFromLocation('blog', { pathname, search }, '/');
  assert.equal(slugAt('/moments/'), 'moments');
  assert.equal(slugAt('/source/ta_timestep_control/'), 'source/ta_timestep_control');
  assert.equal(slugAt('/source/%E4%B8%AD%E6%96%87/'), 'source/中文');
  assert.equal(slugAt('/'), undefined);
  assert.equal(slugAt('/', '?post=legacy&q=gpu'), 'legacy');
  assert.equal(slugAt('/moments/', '?post=other'), 'moments');
  assert.equal(slugAt('/%E0%A4%A/'), undefined);
  // On the homepage, which has no documents, no path is one.
  assert.equal(slugFromLocation('blog', { pathname: '/moments/', search: '' }), undefined);
  assert.equal(absoluteUrl('/about/'), 'https://nymphilia.com/about/');
});

test('a document has one name, and an address that depends on where it is read', () => {
  const name = pageName('blog', 'nested/中文 note');
  assert.equal(name, '/blog/nested/%E4%B8%AD%E6%96%87%20note/');
  const path = 'nested/%E4%B8%AD%E6%96%87%20note/';
  assert.equal(addressOf(name, 'blog'), '/' + path);
  assert.equal(addressOf(name, 'wiki'), 'https://blog.nymphilia.com/' + path);
  assert.equal(addressOf(name), 'https://blog.nymphilia.com/' + path);
  assert.equal(addressOf('/notes/?q=x', 'wiki'), '/?q=x');
  assert.equal(addressOf('/notes/a/#b', 'blog'), 'https://wiki.nymphilia.com/a/#b');
  assert.equal(addressOf('/guestbook/'), '/guestbook/');
  assert.equal(addressOf('/guestbook/', 'blog'), 'https://nymphilia.com/guestbook/');
  // Only the two collections have sites of their own.
  assert.equal(addressOf('/blogs/'), '/blogs/');
});

test('both addresses of one document share its canonical and card', () => {
  const summary = {
    slug: 'nested/中文 note',
    title: 'A < B',
    description: 'Summary',
    date: '2026-01-02',
    updated: '',
    pin: false,
    author: 'Alicia',
    tags: [],
    section: 'life',
    format: 'Markdown',
    readingMinutes: 2,
    hasMath: false,
    share: {
      path: '/nested/中文 note/',
      image: '/images/share/blog/nested/中文 note.abc.jpg',
    },
  };
  const titles = {
    listing: 'Alicia’s Blog',
    missing: 'Not here yet · Alicia’s Blog',
    suffix: ' · Alicia’s Blog',
  };
  const options = {
    section: 'blog',
    slug: 'nested/中文 note',
    summary,
    titles,
    description: 'List description',
    origin: 'https://example.com',
  };
  const meta = contentPageMeta(options);
  assert.deepEqual(meta, {
    type: 'article',
    title: 'A < B · Alicia’s Blog',
    description: 'Summary',
    canonical: 'https://blog.nymphilia.com/nested/%E4%B8%AD%E6%96%87%20note/',
    image: 'https://example.com/images/share/blog/nested/%E4%B8%AD%E6%96%87%20note.abc.jpg',
    imageAlt: 'Share card for A < B',
  });
  assert.deepEqual(
    contentPageMeta({ ...options, slug: 'nested/中文 note' }),
    meta,
    'a ?post= address keeps the same head',
  );
  assert.deepEqual(
    contentPageMeta({
      section: 'blog',
      titles,
      description: 'List description',
      origin: 'https://example.com',
    }),
    {
      type: 'website',
      title: 'Alicia’s Blog',
      description: 'List description',
      canonical: 'https://blog.nymphilia.com/',
    },
  );
  assert.deepEqual(
    contentPageMeta({
      section: 'blog',
      slug: 'gone',
      titles,
      description: 'List description',
      origin: 'https://example.com',
    }),
    {
      type: 'website',
      title: 'Not here yet · Alicia’s Blog',
      description: 'List description',
      canonical: 'https://blog.nymphilia.com/',
    },
  );
  assert.equal(
    contentPageMeta({ ...options, summary: { ...summary, share: undefined } }).image,
    undefined,
  );
});

test('slug paths decode what they encode and reject malformed escapes', () => {
  for (const slug of ['moments', 'nested/中文 note', '100% ready', 'literal%20name', 'hash#query?'])
    assert.equal(decodeSlug(encodeSlug(slug)), slug);
  assert.equal(decodeSlug('ok/%E0%A4%A'), undefined);
  assert.equal(decodeSlug('%'), undefined);
});

test('explicit index documents resolve like their directory addresses', () => {
  const slugAt = (pathname, search = '') => slugFromLocation('notes', { pathname, search }, '/');
  assert.equal(slugAt('/index.html'), undefined);
  assert.equal(slugAt('/nested/post/index.html'), 'nested/post');
  assert.equal(slugAt('/index.html', '?post=legacy'), 'legacy');
  assert.equal(slugAt('/literal%2520name/'), 'literal%20name');
});
