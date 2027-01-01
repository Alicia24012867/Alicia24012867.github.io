import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { brotliDecompressSync } from 'node:zlib';

test('only smaller copies of text files go beside them, with the same time', (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'alicia-compress-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'blog'));
  const files = [
    '404.html',
    'blog/a.css',
    'a.js',
    'a.mjs',
    'a.wasm',
    'a.bcmap',
    'a.svg',
    'a.xml',
    'a.json',
    'a.txt',
    'a.webmanifest',
  ];
  const text = '在同一片天空下。\n'.repeat(80);
  const time = new Date('2026-12-10T08:07:06Z');
  for (const file of [...files, 'a.woff2', 'a.pdf', 'a.png']) {
    const name = path.join(root, file);
    writeFileSync(name, text);
    utimesSync(name, time, time);
  }
  const run = () =>
    execFileSync(process.execPath, [
      path.join(import.meta.dirname, '../scripts/compress.mjs'),
      root,
    ]);
  run();
  for (const file of files) {
    const name = path.join(root, file);
    const copy = readFileSync(name + '.br');
    assert.ok(copy.length < Buffer.byteLength(text));
    assert.equal(brotliDecompressSync(copy).toString(), text);
    assert.equal(readFileSync(name, 'utf8'), text);
    assert.equal(statSync(name + '.br').mtimeMs, statSync(name).mtimeMs);
  }
  writeFileSync(path.join(root, 'a.txt'), 'x');
  run();
  for (const file of ['a.txt', 'a.pdf', 'a.woff2', 'a.png', '404.html.br'])
    assert.ok(!existsSync(path.join(root, file + '.br')));
});
