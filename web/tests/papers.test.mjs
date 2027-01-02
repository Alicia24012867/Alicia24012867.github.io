import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { webRoot } from '../scripts/content/paths.mjs';
import { buildDocumentCatalog } from '../scripts/documents/catalog.mjs';
import { documentsPlugin } from '../scripts/documents/plugin.mjs';
import { appearance, authorship } from '../src/about/authorship.ts';

test('a paper says which of its authors Alicia is, or what its front matter says instead', () => {
  const as = (authors, position = '') => authorship({ authors, position }, 'Alicia');
  assert.equal(as(['Alicia', 'A. Colleague']), 'First author');
  assert.equal(as(['A. Colleague', 'B. Example', 'Alicia']), 'Third author');
  assert.equal(as(['Alicia']), 'Sole author');
  // The name on a paper need not be the one of this site.
  assert.equal(as(['A. Colleague', 'B. Example'], 2), 'Second author');
  assert.equal(as(['A. Colleague', 'Alicia'], 'Co-first author'), 'Co-first author');
  assert.equal(as([...'abcdefghi', 'Alicia']), 'Author 10 of 10');
  assert.equal(as(['A. Colleague']), '');
  assert.equal(as([]), '');
});

test('the year stands apart from where a paper appeared', () => {
  const at = (venue) => appearance({ venue, date: '2026-12-28' });
  assert.deepEqual(at('Preprint, 2025'), { place: 'Preprint', year: '2025' });
  assert.deepEqual(at('Example Symposium 2027'), { place: 'Example Symposium', year: '2027' });
  assert.deepEqual(at('Journal 12(3) (2024)'), { place: 'Journal 12(3)', year: '2024' });
  assert.deepEqual(at('Under review'), { place: 'Under review', year: '2026' });
  assert.deepEqual(at('Report 20263'), { place: 'Report 20263', year: '2026' });
  assert.deepEqual(at(''), { place: '', year: '2026' });
});

test('the homepage learns of the documents and gets none of their files', async (t) => {
  const base = path.join(webRoot, '.astro');
  fs.mkdirSync(base, { recursive: true });
  const root = fs.mkdtempSync(path.join(base, 'papers-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const docs = path.join(root, 'content/docs');
  fs.mkdirSync(path.join(docs, 'papers'), { recursive: true });
  const paper = (name, front) => {
    fs.writeFileSync(path.join(docs, 'papers', name + '.pdf'), '%PDF-1.4');
    fs.writeFileSync(path.join(docs, 'papers', name + '.md'), `---\n${front}\n---\nAbstract.`);
  };
  const named = 'date: 2026-12-28\nauthors: [A. Colleague, Alicia]\nvenue: Preprint, 2026';
  paper('steps', named + '\ntitle: Steps\nposition: 2');
  fs.writeFileSync(path.join(docs, 'papers/steps.tex'), '\\documentclass{article}');
  paper('early', named.replace('12-28', '12-27') + '\ntitle: Early');
  paper('hidden', named + '\ntitle: Hidden\ndraft: true');

  const plugin = documentsPlugin({ sourceRoot: root, elsewhere: true });
  plugin.configResolved({ root, publicDir: path.join(webRoot, 'public'), cacheDir: root });
  const environment = { name: 'ssr' };
  const id = plugin.resolveId('virtual:documents/links');
  const code = await plugin.load.call({ environment, addWatchFile() {} }, id);
  assert.deepEqual(JSON.parse(code.slice('export default '.length, -1)), [
    {
      title: 'Steps',
      date: '2026-12-28',
      section: 'papers',
      authors: ['A. Colleague', 'Alicia'],
      venue: 'Preprint, 2026',
      position: 2,
      latex: '/papers/steps/steps.tex',
      path: '/papers/steps/',
    },
    {
      title: 'Early',
      date: '2026-12-27',
      section: 'papers',
      authors: ['A. Colleague', 'Alicia'],
      venue: 'Preprint, 2026',
      position: '',
      latex: '',
      path: '/papers/early/',
    },
  ]);
  // These are no real PDFs: to copy them it would have to read them, and fail.
  const dir = path.join(root, 'dist');
  await plugin.writeBundle.call({ environment: { name: 'client' } }, { dir });
  assert.equal(fs.existsSync(dir), false);

  for (const position of ['3', '0', '1.5', 'true', '[1]', "'2'"]) {
    paper('steps', named + `\ntitle: Steps\nposition: ${position}`);
    assert.throws(() => buildDocumentCatalog(docs), /steps\.md: position/, position);
  }
});
