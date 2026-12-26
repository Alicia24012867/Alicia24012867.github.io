import test from 'node:test';
import assert from 'node:assert/strict';
import { friendLinks, homepageLinks, linkAddress, visibleLinks } from '../src/config/links.ts';

test('a link shows its address as people write it', () => {
  const address = (url) => linkAddress({ name: 'Link', url });
  assert.equal(address('https://github.com/Alicia24012867'), 'github.com/Alicia24012867');
  assert.equal(address(' https://www.example.com/ '), 'example.com');
  assert.equal(address('http://example.com/a/b/'), 'example.com/a/b');
  assert.equal(address('mailto:hi@example.com'), 'hi@example.com');
  assert.equal(address('https://example.com/%E8%8A%B1'), 'example.com/花');
  // An address that can't be decoded is shown as it is.
  assert.equal(address('https://example.com/%E8'), 'example.com/%E8');
});

test('every configured link leads somewhere, under a name', () => {
  for (const link of visibleLinks([...homepageLinks, ...friendLinks])) {
    assert.ok(URL.canParse(link.url), link.name);
    assert.ok(linkAddress(link));
  }
});
