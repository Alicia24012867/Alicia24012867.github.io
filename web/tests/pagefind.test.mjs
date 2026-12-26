import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildPagefindIndex } from '../scripts/content/pagefind.mjs';
import { bodyMatchesQuery } from '../src/notes/pagefind.ts';

test('Pagefind index shards public notes, drops prebuilt UI assets, and excludes locked notes', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'alicia-pagefind-test-'));
  try {
    await buildPagefindIndex(
      [
        {
          slug: 'source/timestep',
          title: 'Timestep Control',
          description: 'ngspice notes',
          tags: ['spice'],
          searchText: 'TA 主循环 DCtran 和 CKTtrunc 负责自适应步长控制。',
          locked: false,
        },
        {
          slug: 'secret/diary',
          title: 'Private Note',
          description: '',
          tags: [],
          searchText: 'TOPSECRETPHRASEONLYINLOCKEDNOTE',
          locked: true,
        },
      ],
      { basePath: '/', outputPath: out },
    );
    assert.ok(fs.existsSync(path.join(out, 'pagefind.js')));
    assert.ok(fs.existsSync(path.join(out, 'pagefind-entry.json')));
    assert.ok(!fs.existsSync(path.join(out, 'pagefind-ui.js')));
    const entry = JSON.parse(fs.readFileSync(path.join(out, 'pagefind-entry.json'), 'utf8'));
    assert.equal(entry.languages.zh.page_count, 1);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('bodyMatchesQuery matches Chinese, English, and multi-term queries without TeX false positives', () => {
  const body =
    'Part 1: TA 主循环 DCtran(src/spicelib/analysis/dctran.c) 使用 CKTtrunc 计算 $$\\frac{f^{(n)}(\\xi)}{n!}$$ 与自适应步长。';
  assert.equal(bodyMatchesQuery(body, '步长'), true);
  assert.equal(bodyMatchesQuery(body, 'dctran'), true);
  assert.equal(bodyMatchesQuery(body, 'CKTtrunc'), true);
  assert.equal(bodyMatchesQuery(body, 'DCtran 自适应'), true);
  // Single-letter TeX variables (n, x, i, e, s, t) must not falsely satisfy unknown English words.
  assert.equal(bodyMatchesQuery(body, 'nonexistent'), false);
  assert.equal(bodyMatchesQuery(body, '   '), false);
});
