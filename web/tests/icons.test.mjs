import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const entries = ['src/layouts/Page.astro', 'sites/blog/pages/admin/[...index].astro'];
const read = (file, encoding) => readFileSync(new URL('../' + file, import.meta.url), encoding);

/** Walks PNG chunks after the 8-byte signature and checks the image has no alpha channel or tRNS. */
function isOpaquePng(png) {
  const colorType = png[25];
  if (colorType === 2) return true;
  if (colorType !== 3) return false;
  for (let offset = 8; offset + 12 <= png.length; ) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('latin1', offset + 4, offset + 8);
    if (type === 'tRNS') return false;
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  return true;
}

test('every page names the site icon and the home screen icon', () => {
  for (const entry of entries) {
    const html = entry.endsWith('.astro')
      ? read(entry, 'utf8').replaceAll('href="/', 'href="%BASE_URL%')
      : read(entry, 'utf8');
    assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="%BASE_URL%favicon\.svg" \/>/);
    assert.match(html, /<link rel="apple-touch-icon" href="%BASE_URL%apple-touch-icon\.png" \/>/);
  }
});

test('the home screen icon is an opaque 180 px square PNG', () => {
  const png = read('public/apple-touch-icon.png');
  assert.equal(png.readUInt32BE(0), 0x89504e47);
  assert.equal(png.toString('latin1', 12, 16), 'IHDR');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [180, 180]);
  // Opaque RGB or palette without tRNS: iPhones would fill transparent corners with black.
  assert.ok(isOpaquePng(png), 'apple-touch-icon.png must have no transparency');
});

test('every page of the homepage’s site names its manifest, whose icons are there', () => {
  // It can be put on a home screen as an app. The blog and the wiki are not apps of their own.
  assert.match(
    read('src/layouts/Page.astro', 'utf8'),
    /site === 'home' && <link rel="manifest" href="\/manifest\.webmanifest" \/>/,
  );
  const manifest = JSON.parse(read('public/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.name && manifest.short_name.length <= 12);
  for (const icon of manifest.icons) {
    const png = read('public' + icon.src);
    const [width, height] = icon.sizes.split('x').map(Number);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], icon.src);
    assert.ok(isOpaquePng(png), `${icon.src} is opaque`);
  }
  const sizes = manifest.icons
    .filter((icon) => icon.purpose !== 'maskable')
    .map((icon) => icon.sizes);
  assert.deepEqual(sizes, ['192x192', '512x512']);
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable' && icon.sizes === '512x512'));
});
