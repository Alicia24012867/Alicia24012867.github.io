import test from 'node:test';
import assert from 'node:assert/strict';
import { preprocessCSS, resolveConfig } from 'vite';
import { hoverForPointers } from '../scripts/hover.mjs';

const config = await resolveConfig(
  { configFile: false, css: { postcss: { plugins: [hoverForPointers()] } } },
  'build',
);
/** The styles as the plugin leaves them, on one line. */
const built = async (css) =>
  (await preprocessCSS(css, 'page.css', config)).code.replace(/\s+/g, ' ').trim();

test('a hover look is left to pointers that hover, so that a tap leaves none behind', async () => {
  assert.equal(
    await built('a:hover { color: red }'),
    '@media (hover: hover) { a:hover { color: red } }',
  );
  assert.equal(
    await built('@media (max-width: 600px) { a:hover { color: red } }'),
    '@media (max-width: 600px) { @media (hover: hover) { a:hover { color: red } } }',
  );
});

test('the other selectors of the same rule still hold for everyone', async () => {
  assert.equal(
    await built('a:hover, a:focus-visible { color: red }'),
    'a:focus-visible { color: red } @media (hover: hover) { a:hover { color: red } }',
  );
  // A comma inside brackets parts no selectors.
  assert.equal(
    await built(':is(a, b):hover i, u { color: red }'),
    'u { color: red } @media (hover: hover) { :is(a, b):hover i { color: red } }',
  );
});

test('rules without hover, and those that ask about the pointer themselves, stay as written', async () => {
  for (const css of [
    'a:active { color: red }',
    '@media (hover: hover) { a:hover { color: red } }',
    '@media (hover: none) { a:hover { color: red } }',
  ]) {
    assert.equal(await built(css), css);
  }
});
