import test from 'node:test';
import assert from 'node:assert/strict';
import { compileArticle } from '../scripts/content/compile.mjs';
import { plainText } from '../scripts/content/text.mjs';

test('plain text keeps superscripts and escaped text while removing footnote references', () => {
  for (const [html, expected] of [
    ['<p>Hello <b>world</b></p>', 'Hello world'],
    ['x<sup>2</sup>', 'x2'],
    ['<sup>outer<sup>inner</sup></sup>', 'outerinner'],
    ['A<sup class="footnote-ref"><a href="#fn">1</a></sup> B', 'A B'],
    ['<sup class="footnote-ref">hidden<sup>also hidden</sup></sup>visible', 'visible'],
    ['<code>&lt;sup&gt;literal&lt;/sup&gt; &amp; &#20013;</code>', '<sup>literal</sup> & 中'],
    ['&amp;lt;b&amp;gt;', '&lt;b&gt;'],
    ['<script>hidden()</script><!-- hidden --><p>visible</p>', 'visible'],
  ])
    assert.equal(plainText(html), expected, html);
});

test('Markdown fixture renders a unique title, code, tables, tasks and local images', () => {
  const source = [
    '---',
    'title: Syntax coverage',
    'date: 2026-09-19',
    'section: 学习',
    '---',
    '# Syntax coverage',
    '## Code',
    '```python',
    'def add(a, b): return a + b',
    '```',
    '## Table',
    '| Key | Value |',
    '| --- | --- |',
    '| a | b |',
    '## Tasks',
    '- [x] Done',
    '- [ ] Next',
    '## Math',
    '$E=mc^2$',
    '## Diagram',
    '```mermaid',
    'flowchart LR',
    'A --> B',
    '```',
    '## Media',
    '![Fixture](./assets/fixture.svg)',
    '<details><summary>Details</summary><p>Text.</p></details>',
    '',
    'Reference[^note].',
    '',
    '[^note]: Footnote text.',
  ].join('\n');
  const article = compileArticle(source, 'test.md', (asset) => `/built/${asset}`);
  assert.equal(article.slug, 'test');
  assert.equal(article.date, '2026-09-19');
  assert.equal(article.format, 'Markdown');
  assert.equal(article.section, '学习');
  assert.match(article.html, /class="footnote-ref"/);
  assert.match(article.html, /class="article-footnotes"/);
  assert.ok(article.headings.length >= 6);
  assert.doesNotMatch(article.html, /<h1\b/);
  assert.match(article.html, /class="hljs-keyword"/);
  assert.match(article.html, /class="article-table"/);
  assert.match(article.html, /class="copy-code"/);
  assert.match(article.html, /class="katex"/);
  assert.match(article.html, /class="article-mermaid"/);
  assert.match(article.html, /type="checkbox" disabled/);
  assert.match(article.html, /src="\/built\/assets\/fixture.svg"/);
  assert.match(article.html, /<details>/);
});

test('HTML articles share metadata and headings, and remove document chrome and active content', () => {
  const article = compileArticle(
    '---\ntitle: HTML 示例\ndate: 2026-09-18\ntags: [HTML]\n---\n<!doctype html><html><head><title>不该显示</title><style>body{display:none}</style></head><body><h1>HTML 示例</h1><h2 id="intro">章节</h2><p style="color:red" onclick="alert(1)">正文</p><script>alert(1)</script><iframe src="https://example.com"></iframe><a href="javascript:alert(1)">链接</a></body></html>',
    'example.html',
  );
  assert.equal(article.title, 'HTML 示例');
  assert.equal(article.format, 'HTML');
  assert.deepEqual(article.headings, [{ id: 'intro', text: '章节', level: 2 }]);
  assert.match(article.html, /<p>正文<\/p>/);
  assert.doesNotMatch(
    article.html,
    /不该显示|display:none|onclick|style=|<script|<iframe|javascript:/,
  );
});

test('article galleries preserve the allowed class and resolve full-size image links', () => {
  const article = compileArticle(
    '<div class="article-gallery arbitrary" style="display:none"><figure><a href="./assets/photo.jpeg" aria-label="View full size"><img src="./assets/photo.jpeg" alt="Photo"></a><figcaption>Caption</figcaption></figure></div>',
    'gallery.md',
    (asset) => `/built/${asset}`,
  );
  assert.match(article.html, /class="article-gallery"/);
  assert.match(article.html, /href="\/built\/assets\/photo.jpeg"/);
  assert.match(article.html, /src="\/built\/assets\/photo.jpeg"/);
  assert.match(article.html, /<figcaption>Caption<\/figcaption>/);
  assert.doesNotMatch(article.html, /arbitrary|display:none/);
});

test('nested article links and attachments resolve under the article directory', () => {
  const article = compileArticle(
    '# Example\n\n[下一篇](../test.md#section-intro)\n\n![图](../assets/sky.webp)\n\n[PDF](./notes.pdf)\n\n![公共图](/images/summer-sky.webp)',
    '2026/note.md',
    (asset) => `../bundled/${asset}`,
  );
  assert.match(article.html, /href="\/test\/#section-intro"/);
  assert.match(article.html, /src="\.\.\/bundled\/assets\/sky.webp"/);
  assert.match(article.html, /href="\.\.\/bundled\/2026\/notes.pdf"/);
  assert.match(article.html, /src="\/images\/summer-sky.webp"/);
});

test('links use the static address of their own collection and ?post= links stay reachable', () => {
  const note = compileArticle('[Next](./other.md#top)', 'source/first.md', undefined, undefined, {
    collection: 'notes',
  });
  assert.match(note.html, /href="\/source\/other\/#top"/);
  const legacy = compileArticle('[Old](?post=nested%2Fold#intro)\n\n[Keep](?q=sky)', 'note.md');
  assert.match(legacy.html, /href="\/nested\/old\/#intro"/);
  assert.match(legacy.html, /href="\?q=sky"/);
});

test('headings have stable unique anchors and metadata falls back to normal article content', () => {
  const article = compileArticle(
    '# Research & curiosity\n\nA small beginning.\n\n## 重复标题\n\nText\n\n## 重复标题',
    'a-note.md',
  );
  assert.equal(article.title, 'Research & curiosity');
  assert.equal(article.description, 'A small beginning.');
  assert.deepEqual(
    article.headings.map((heading) => heading.id),
    ['section-重复标题', 'section-重复标题-2'],
  );
});

test('markdown math is rendered after sanitizing, and dollar signs in code stay literal', () => {
  const article = compileArticle(
    '# Math\n\nEnergy $E=mc^2$ stays inline.\n\n$$\\alpha + \\beta$$\n\n```js\nconst price = "$5"\n```\n',
    'math.md',
  );
  assert.match(article.html, /class="katex"/);
  assert.match(article.html, /class="article-math"/);
  assert.match(article.html, /\$5/);
  assert.doesNotMatch(article.html, /ALICIA_MATH_PLACEHOLDER|\$E=mc\^2\$/);
});

test('brackets and marks that touch a formula stay on its line', () => {
  const lines = (source) =>
    compileArticle(source, 'touching.md')
      .html.split('<span class="formula-line">')
      .slice(1)
      .map((part) => part.replace(/<span class="katex">[\s\S]*<\/span><\/span><\/span>/, '…'))
      .map((part) => part.slice(0, part.indexOf('</span>')));
  assert.deepEqual(lines('The rate is O($h^3$) / h.'), ['(…)']);
  assert.deepEqual(lines('Of $x$, here.\n\n均为$h_n$。'), ['…,', '…。']);
  assert.deepEqual(lines('An $x$ alone, $$y$$ and `$z$.` in code.'), []);
  assert.deepEqual(lines('Long: $a + b + c + d + e + f + g + h + i$.'), []);
  // An entity after a formula is left whole.
  assert.match(compileArticle('$x$&gt; 1', 'entity.md').html, /<\/span>&gt; 1/);
});

test('mermaid fences become diagrams with escaped source, not executable HTML', () => {
  const article = compileArticle(
    '# Diagram\n\n```mermaid\nflowchart LR\n  A["<script>alert(1)</script>"] --> B\n```\n',
    'diagram.md',
  );
  assert.match(article.html, /class="article-mermaid"/);
  assert.match(article.html, /flowchart LR/);
  assert.match(article.html, /&lt;script&gt;/);
  assert.doesNotMatch(article.html, /<script|ALICIA_MATH_PLACEHOLDER/);
});

test('footnotes stay out of code', () => {
  const footnoted = compileArticle(
    'See this[^1] and `[^skip]`.\n\n```js\nconst mark = "[^skip]";\n```\n\n[^1]: Safe <script>alert(1)</script> note.\n[^skip]: unused\n',
    'notes.md',
  );
  assert.match(footnoted.html, /class="footnote-ref"/);
  assert.match(footnoted.html, /Safe/);
  assert.match(footnoted.html, /\[(?:\^|&caret;)?skip\]|\[\^skip\]/);
  assert.doesNotMatch(footnoted.html, /<script/);
});

test('Markdown and HTML preserve trimmed section names for collection-specific grouping', () => {
  for (const extension of ['md', 'html']) {
    const file = `section.${extension}`;
    const sectionOf = (value) => compileArticle(`---\nsection: ${value}\n---\nBody`, file).section;
    for (const value of [
      '学习',
      'life',
      'travel',
      '读书笔记',
      'AI Research',
      'C++ / C# & Rust',
      '__proto__',
    ])
      assert.equal(sectionOf(JSON.stringify(`  ${value}  `)), value);
    for (const value of ['', 'null', '""', '"   "']) assert.equal(sectionOf(value), '');
    assert.equal(compileArticle('Body', file).section, '');
    for (const value of ['42', 'true', '[]', '{}', '[travel]'])
      assert.throws(() => sectionOf(value), /section 必须是字符串/);
  }
});

test('pin front matter accepts booleans, defaults to false and never publishes drafts', () => {
  for (const extension of ['md', 'html']) {
    const file = `pinned.${extension}`;
    assert.equal(compileArticle('---\npin: true\n---\nBody', file).pin, true);
    assert.equal(compileArticle('---\npin: false\n---\nBody', file).pin, false);
    assert.equal(compileArticle('Body', file).pin, false);
    assert.equal(compileArticle('---\npin: true\ndraft: true\n---\nBody', file), null);
    for (const value of ['"true"', '"false"', '1', 'yes', 'null', '[]', '{}', '']) {
      assert.throws(
        () => compileArticle(`---\npin: ${value}\n---\nBody`, file),
        /pin 必须是布尔值/,
      );
    }
  }
});

test('drafts are excluded; invalid metadata and escaping paths fail clearly', () => {
  assert.equal(compileArticle('---\ndraft: true\n---\nPrivate draft', 'draft.md'), null);
  assert.throws(() => compileArticle('---\ndate: 2026-02-30\n---\nText', 'invalid.md'), /有效的/);
  assert.throws(() => compileArticle('---\ntags: hello\n---\nText', 'invalid.md'), /字符串列表/);
  assert.throws(() => compileArticle('---\ntitle: Broken\nText', 'invalid.md'), /缺少结束/);
  assert.throws(() => compileArticle('![secret](../../secrets.png)', 'note.md'), /不可越过/);
});

test('front matter YAML problems name the file and its own line, and warnings fail too', () => {
  assert.throws(
    () => compileArticle('---\ntitle: Fine\ndescription: a: b\n---\nText', 'broken.md'),
    {
      message:
        /^broken\.md: front matter 格式有误：Nested mappings .* at line 3, column 14:\n\ndescription: a: b\n/,
    },
  );
  // A title that starts with ! is a YAML tag, which would drop the title.
  assert.throws(() => compileArticle('---\ntitle: !Wow\n---\nText', 'tagged.md'), {
    message: /^tagged\.md: front matter 格式有误：Unresolved tag: !Wow at line 2, column 8/,
  });
  assert.equal(compileArticle("---\ntitle: '!Wow'\n---\nText", 'quoted.md').title, '!Wow');
});

test('a path in a heading may break after its slashes, and reads as it was written', () => {
  const article = compileArticle(
    '# Path\n\n## Loop DCtran(src/spicelib/analysis/dctran.c)\n\n## `a/b/c` and/or $x/y/z$\n\ntext',
    'path.md',
  );
  assert.match(
    article.html,
    />Loop DCtran\(src\/<wbr>spicelib\/<wbr>analysis\/<wbr>dctran\.c\)<\/h2>/,
  );
  assert.match(article.html, /<code>a\/<wbr>b\/<wbr>c<\/code> and\/or /);
  assert.equal(article.html.split('<wbr>').length, 6);
  assert.deepEqual(
    article.headings.map((heading) => heading.text),
    ['Loop DCtran(src/spicelib/analysis/dctran.c)', 'a/b/c and/or x/y/z'],
  );
  assert.ok(article.searchText.includes('DCtran(src/spicelib/analysis/dctran.c)'));
});

test('math and footnotes produce readable titles, summaries and stable heading ids', () => {
  const article = compileArticle(
    '# Energy $E=mc^2$\n\nAbout $x+y$.[^a]\n\n## More $x^2$\n\n[^a]: A note.',
    'math-title.md',
  );
  assert.equal(article.title, 'Energy E=mc^2');
  assert.equal(article.description, 'About x+y.');
  assert.deepEqual(article.headings, [{ id: 'section-more-x-2', text: 'More x^2', level: 2 }]);
  assert.doesNotMatch(
    JSON.stringify(article),
    /ALICIA_MATH_PLACEHOLDER|ALICIA_FNREF|data-math-index/,
  );
  assert.match(article.html, /<math\b/); // Accessible MathML accompanies the visual formula.
});

test('a path from the root leads to the one of the four sites that has the page', () => {
  const source =
    '[Post](/blog/moments/#album) [Me](/about/) [Note](/notes/source/other/?q=x) [Notes](/notes/) [PDF](/docs/summaries/x/) [Card](/images/sky.webp)';
  const hrefs = (collection) =>
    [
      ...compileArticle(source, 'source/first.md', undefined, undefined, {
        collection,
      }).html.matchAll(/href="([^"]*)"/g),
    ].map((match) => match[1]);
  assert.deepEqual(hrefs('blog'), [
    '/moments/#album',
    'https://nymphilia.com/about/',
    'https://wiki.nymphilia.com/source/other/?q=x',
    'https://wiki.nymphilia.com/',
    'https://docs.nymphilia.com/summaries/x/',
    '/images/sky.webp',
  ]);
  assert.deepEqual(hrefs('notes'), [
    'https://blog.nymphilia.com/moments/#album',
    'https://nymphilia.com/about/',
    '/source/other/?q=x',
    '/',
    'https://docs.nymphilia.com/summaries/x/',
    '/images/sky.webp',
  ]);
});

test('footnotes cannot modify link attributes or nest anchors inside other links', () => {
  const article = compileArticle(
    '[link](https://example.com "note[^a]") [A[^a]](https://example.com)\n\n<a href="https://example.com" title="[^a]">[^a]</a>\n\n[^a]: Unused note.',
    'attributes.md',
  );
  assert.match(article.html, /title="note\[\^a\]"/);
  assert.match(article.html, /title="\[\^a\]"/);
  assert.doesNotMatch(article.html, /<sup|article-footnotes/);
});

test('indented and tilde fences, multi-backtick spans and HTML code preserve literal syntax', () => {
  const article = compileArticle(
    '   ```text\n[^a]: stays code\n$x$\n   ```\n\n~~~text\n[^a]\n~~~\n\n``[^a] ` $x$`` and <code>[^a] $x$</code>\n\nReference[^a].',
    'code.md',
  );
  assert.match(article.html, /<code class="hljs">\[\^a\]: stays code\n\$x\$/);
  assert.match(article.html, /<code>\[\^a\] \$x\$<\/code>/);
  assert.match(article.html, /<p>Reference\[\^a\].<\/p>/);
  assert.doesNotMatch(article.html, /footnote-ref|class="katex"/);
});

test('colliding footnote labels receive unique anchors and each occurrence has a backlink', () => {
  const article = compileArticle(
    'One[^a.b]. Two[^a-b]. Again[^a.b].\n\n[^a.b]: First.\n[^a-b]: Second.',
    'notes.md',
  );
  const ids = [...article.html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const match of article.html.matchAll(/href="#([^"]+)"/g))
    assert.ok(ids.includes(match[1]), `Missing target ${match[1]}`);
  assert.equal((article.html.match(/class="footnote-back"/g) || []).length, 3);
  assert.equal(article.description, 'One. Two. Again.');
});

test('footnotes support multiple paragraphs, nested code and formulas without shared state', () => {
  const article = compileArticle(
    'One[^a].\n\n[^a]: First $x^2$.\n\n    Second with **bold**.\n\n    ```text\n    [^not]: literal\n    ```\n\nEnd.',
    'notes.md',
  );
  assert.match(article.html, /class="katex"/);
  assert.match(article.html, /Second with <strong>bold<\/strong>/);
  assert.match(article.html, /\[\^not\]: literal/);
  assert.match(article.html, /<p>End.<\/p>/);
  assert.doesNotMatch(compileArticle('Undefined[^a].', 'next.md').html, /footnote-ref/);
});

test('literal placeholder-like prose and code are not rewritten', () => {
  const article = compileArticle(
    'Literal ALICIA_MATH_PLACEHOLDER_0 and ALICIA_FNREF_0_1. Math $a < b$.\n\n`<span data-math-index="0">x</span>`',
    'literal.md',
  );
  assert.match(article.html, /Literal ALICIA_MATH_PLACEHOLDER_0 and ALICIA_FNREF_0_1/);
  assert.match(article.html, /&lt;span data-math-index=/);
  assert.match(article.html, /class="katex"/);
});

test('unsafe math remains untrusted and normal currency stays literal', () => {
  const article = compileArticle(
    'Price $5 and $10.\n\n$\\href{javascript:alert(1)}{bad}$',
    'safe-math.md',
  );
  assert.match(article.html, /Price \$5 and \$10/);
  assert.doesNotMatch(article.html, /href="javascript:|<script|onerror=/);
});

test('metadata trims tags, handles BOM/CRLF and rejects quoted draft booleans', () => {
  const article = compileArticle(
    '\uFEFF---\r\ntags: [" 学习 ", 学习, ""]\r\n---\r\n# Title\r\n\r\nBody.',
    'note.md',
  );
  assert.deepEqual(article.tags, ['学习']);
  assert.equal(article.title, 'Title');
  assert.equal(compileArticle('---\n---\n# Empty metadata', 'empty.md').title, 'Empty metadata');
  assert.throws(() => compileArticle('---\ndraft: "true"\n---\nDraft', 'draft.md'), /布尔值/);
});

test('malformed and encoded traversal links are rejected and query links stay intact', () => {
  assert.throws(() => compileArticle('![x](%2e%2e%5csecret.png)', 'note.md'), /不可越过/);
  assert.throws(() => compileArticle('[x](%invalid)', 'note.md'), /无效的链接/);
  const article = compileArticle(
    '[search](?q=hello)\n\n[mail](mailto:a@example.com)\n\n[external](https://example.com)',
    'note.md',
  );
  assert.match(article.html, /href="\?q=hello"/);
  assert.match(article.html, /href="mailto:a@example.com"/);
  assert.match(article.html, /target="_blank" rel="noopener noreferrer"/);
});

test('metadata accepts zoned timestamps and rejects malformed or impossible dates', () => {
  const article = compileArticle(
    '---\ndate: 2026-09-19T09:00:00+08:00\nupdated: 2026-09-19T10:30:00+08:00\n---\nText',
    'note.md',
  );
  assert.equal(article.date, '2026-09-19T09:00:00+08:00');
  assert.equal(article.updated, '2026-09-19T10:30:00+08:00');
  for (const field of ['date', 'updated']) {
    for (const value of [
      '2026-02-30',
      '2026-02-30T09:00:00Z',
      '2026-09-19T24:00:00Z',
      'yesterday',
      '2026-09-19T09:00:00',
    ]) {
      assert.throws(
        () => compileArticle(`---\n${field}: ${value}\n---\nText`, 'invalid.md'),
        new RegExp(`${field} 请使用有效的`),
      );
    }
  }
  assert.throws(
    () => compileArticle('---\nupdated: 42\n---\nText', 'invalid.md'),
    /updated 必须是字符串/,
  );
});

test('reading time handles Chinese, English, mixed text and minute boundaries', () => {
  const cases = [
    ['', 1],
    ['。！ —', 1],
    ['字'.repeat(350), 1],
    ['字'.repeat(351), 2],
    ['𠮷'.repeat(351), 2],
    ['word '.repeat(220), 1],
    ['word '.repeat(221), 2],
    ['字'.repeat(175) + ' word'.repeat(110), 1],
    ['字'.repeat(176) + ' word'.repeat(110), 2],
    ['word字word '.repeat(100), 2],
    ['word '.repeat(2200), 10],
  ];
  for (const [body, expected] of cases) {
    for (const extension of ['md', 'html']) {
      assert.equal(
        compileArticle(body, `reading.${extension}`).readingMinutes,
        expected,
        `${extension}: ${body.slice(0, 30)} (${body.length} characters)`,
      );
    }
  }
});

test('word counts respect HTML block boundaries and inline formatting', () => {
  for (const body of [
    '<p>word</p>'.repeat(221),
    `<p>${'word<br>'.repeat(221)}</p>`,
    `<table><tr>${'<td>word</td>'.repeat(221)}</tr></table>`,
    'word<p>word</p>'.repeat(111),
    '<span>word</span><hr>'.repeat(221),
  ]) {
    assert.equal(compileArticle(body, 'blocks.html').readingMinutes, 2);
  }
  assert.equal(
    compileArticle('<p>read<strong>ing</strong></p>'.repeat(220), 'inline.html').readingMinutes,
    1,
  );
});

test('reading time includes footnotes once without generated labels or reference numbers', () => {
  const article = (words) =>
    compileArticle(`word[^a] word[^a]\n\n[^a]: ${'word '.repeat(words)}`, 'footnotes.md');
  assert.equal(article(218).readingMinutes, 1);
  assert.equal(article(219).readingMinutes, 2);
});

test('reading time counts authored code and math without metadata, markup or added controls', () => {
  const metadata = `---\ntitle: ${'title '.repeat(500)}\ndescription: ${'summary '.repeat(500)}\n---\n`;
  assert.equal(compileArticle(`${metadata}word`, 'metadata.md').readingMinutes, 1);
  assert.equal(
    compileArticle(`<p title="${'attribute '.repeat(500)}">word</p>`, 'markup.html').readingMinutes,
    1,
  );
  assert.equal(
    compileArticle('```text\n' + 'word '.repeat(220) + '\n```', 'code.md').readingMinutes,
    1,
  );
  assert.equal(
    compileArticle('```text\n' + 'word '.repeat(221) + '\n```', 'code.md').readingMinutes,
    2,
  );
  assert.equal(compileArticle('$x$ '.repeat(220), 'math.md').readingMinutes, 1);
});

test('reading time preserves escaped code and ignores sanitized attributes and hidden content', () => {
  assert.equal(
    compileArticle('<code>&lt;p&gt;word&lt;/p&gt;</code> '.repeat(74), 'escaped.html')
      .readingMinutes,
    2,
  );
  const attributes = 'extra '.repeat(500);
  assert.equal(
    compileArticle(
      `<a href="https://example.com" title="a > ${attributes}">word</a>`,
      'attributes.html',
    ).readingMinutes,
    1,
  );
  assert.equal(
    compileArticle(
      `<head><title>${attributes}</title></head><script>${attributes}</script><p>word</p>`,
      'hidden.html',
    ).readingMinutes,
    1,
  );
});

test('word counts add Chinese characters and English words without markup', () => {
  const count = (body, file = 'count.md') => compileArticle(body, file).wordCount;
  assert.equal(count(''), 0);
  assert.equal(count('。！ —'), 0);
  assert.equal(count('字'.repeat(350)), 350);
  assert.equal(count('𠮷'.repeat(3)), 3);
  assert.equal(count('word '.repeat(220)), 220);
  assert.equal(count('字'.repeat(175) + ' word'.repeat(110)), 285);
  assert.equal(count('<p title="attribute word">word</p>', 'count.html'), 1);
  assert.equal(count('~~~text\nword word\n~~~'), 2);
  assert.equal(count('word[^a]\n\n[^a]: two words'), 3);
  assert.equal(count('---\ntitle: ' + 'title '.repeat(50) + '\n---\n\nword'), 1);
});
