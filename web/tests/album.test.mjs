import test from 'node:test';
import assert from 'node:assert/strict';
import { isAlbumHash } from '../src/config/album.ts';

test('the cover and individual photographs have separate addresses from the blog post', () => {
  for (const hash of ['#album', '#album/1fxpmcr']) assert.ok(isAlbumHash(hash));
  for (const hash of ['#albums', '#album/', '#main', '#album/1/more', ''])
    assert.equal(isAlbumHash(hash), false);
});
