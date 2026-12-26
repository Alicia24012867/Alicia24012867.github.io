import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compileArticle } from '../scripts/content/compile.mjs';
import { closeMermaidRenderer, renderStaticMermaid } from '../scripts/content/mermaid.mjs';

test('build-time Mermaid renders paired day/night SVGs with distinct IDs and caches by content', async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'alicia-mermaid-test-'));
  try {
    const plain = '<p>No diagrams here.</p>';
    assert.equal(await renderStaticMermaid(plain, { cacheDir }), plain);

    const article = compileArticle(
      '# Flow\n\n```mermaid\nflowchart TD\n  A[Start] --> B[Finish]\n```\n',
      'flow.md',
    );
    const first = await renderStaticMermaid(article.html, { lang: 'en', cacheDir });
    const cached = await renderStaticMermaid(article.html, { lang: 'en', cacheDir });
    assert.equal(first, cached);
    assert.match(first, /class="article-mermaid is-rendered"/);
    assert.match(
      first,
      /<div class="mermaid-svg is-day" role="img" aria-label="Mermaid diagram"><svg\b/,
    );
    assert.match(
      first,
      /<div class="mermaid-svg is-night" role="img" aria-label="Mermaid diagram"><svg\b/,
    );
    // Day and night SVGs stay in the same DOM and must not share SVG element IDs.
    const ids = [...first.matchAll(/<svg\b[^>]*\bid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1]);
    assert.ok(fs.readdirSync(cacheDir).some((file) => file.endsWith('.json')));
  } finally {
    await closeMermaidRenderer();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});
