import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  lineSpacings,
  markTextSettings,
  readTextSettings,
  steppedTextSize,
  textFonts,
  textPapers,
  textSettingsKey,
  textSizes,
  textWidths,
  usualText,
  writtenTextSettings,
} from '../src/content/reader/textSettings.ts';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

// An element that only keeps its attributes.
function element() {
  const attributes = new Map();
  return {
    attributes,
    dataset: {},
    setAttribute: (name, value) => attributes.set(name, String(value)),
    removeAttribute: (name) => attributes.delete(name),
  };
}

const every = textSizes.flatMap((size) =>
  lineSpacings.flatMap((spacing) =>
    textWidths.flatMap((width) =>
      textPapers.flatMap((paper) =>
        textFonts.map((font) => ({ size, spacing, width, paper, font })),
      ),
    ),
  ),
);

test('kept settings are read back, each unknown one as usual', () => {
  assert.deepEqual(readTextSettings(null), usualText);
  assert.deepEqual(readTextSettings('{"size":"112"}'), { ...usualText, size: '112' });
  assert.deepEqual(
    readTextSettings('{"spacing":"relaxed","width":"wide","paper":"warm","font":"serif"}'),
    {
      size: '100',
      spacing: 'relaxed',
      width: 'wide',
      paper: 'warm',
      font: 'serif',
    },
  );
  // Values from elsewhere, or broken ones, leave the text as usual.
  assert.deepEqual(
    readTextSettings(
      '{"size":"300","spacing":"wide","width":"huge","paper":"blue","font":"comic"}',
    ),
    usualText,
  );
  assert.deepEqual(readTextSettings('{"size":112}'), usualText);
  assert.deepEqual(readTextSettings('{"size":'), usualText);
  assert.deepEqual(readTextSettings('[1,2]'), usualText);
  assert.deepEqual(readTextSettings('"serif"'), usualText);
});

test('only the changed settings are kept, and usual ones keep nothing', () => {
  assert.equal(writtenTextSettings(usualText), null);
  assert.equal(writtenTextSettings({ ...usualText, font: 'serif' }), '{"font":"serif"}');
  for (const settings of every)
    assert.deepEqual(readTextSettings(writtenTextSettings(settings)), settings);
});

test('the size steps up and down, and stops at either end', () => {
  assert.equal(steppedTextSize('100', 1), '112');
  assert.equal(steppedTextSize('100', -1), '90');
  assert.equal(steppedTextSize('140', 1), undefined);
  assert.equal(steppedTextSize('90', -1), undefined);
  assert.equal(textSizes.indexOf(usualText.size), 1);
});

test('the page is marked with the changed settings only', () => {
  const root = element();
  markTextSettings(root, {
    size: '125',
    spacing: 'normal',
    width: 'narrow',
    paper: 'warm',
    font: 'serif',
  });
  assert.deepEqual(Object.fromEntries(root.attributes), {
    'data-reading-size': '125',
    'data-reading-width': 'narrow',
    'data-reading-paper': 'warm',
    'data-reading-font': 'serif',
  });
  markTextSettings(root, usualText);
  assert.equal(root.attributes.size, 0);
});

test('each page marks the kept settings before it is drawn, as the reader would', () => {
  for (const page of ['sites/blog/Blog.astro', 'sites/wiki/Wiki.astro']) {
    const html = read(page);
    const scripts = [...html.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map(
      (match) => match[1],
    );
    assert.equal(scripts.length, 1, page);
    const kept = [
      ...every.slice(0, 24).map(writtenTextSettings),
      '{"size":"300","font":"serif"}',
      '{"width":"wide","paper":"warm"}',
      '{"size":',
      'null',
      '7',
    ];
    for (const saved of kept) {
      const root = element();
      const storage = { [textSettingsKey]: saved };
      vm.runInNewContext(scripts[0], {
        document: { documentElement: root },
        localStorage: { getItem: (key) => storage[key] ?? null },
        JSON,
      });
      const expected = element();
      markTextSettings(expected, readTextSettings(saved));
      // Unknown values may be marked too; the styles only know the real ones.
      const known = [...root.attributes].filter(([name, value]) => {
        const key = name.replace('data-reading-', '');
        return (
          usualText[key] !== value &&
          readTextSettings(JSON.stringify({ [key]: value }))[key] === value
        );
      });
      assert.deepEqual(
        Object.fromEntries(known),
        Object.fromEntries(expected.attributes),
        `${page}: ${saved}`,
      );
    }
    // Cookie settings take precedence over localStorage across subdomains.
    const cookieRoot = element();
    vm.runInNewContext(scripts[0], {
      document: {
        cookie: `${textSettingsKey}=${encodeURIComponent('{"paper":"warm","width":"narrow"}')}`,
        documentElement: cookieRoot,
      },
      localStorage: { getItem: () => '{"paper":"white"}' },
      JSON,
      decodeURIComponent,
    });
    assert.deepEqual(Object.fromEntries(cookieRoot.attributes), {
      'data-reading-paper': 'warm',
      'data-reading-width': 'narrow',
    });
    // A choice from another subdomain, back to the usual too, overrides stale localStorage, and
    // what was chosen here before they shared it stays.
    const resetRoot = element();
    vm.runInNewContext(scripts[0], {
      document: {
        cookie: `${textSettingsKey}=${encodeURIComponent('{"paper":null,"font":null}')}`,
        documentElement: resetRoot,
      },
      localStorage: { getItem: () => '{"paper":"warm","font":"serif","size":"112"}' },
      JSON,
      decodeURIComponent,
    });
    assert.deepEqual(Object.fromEntries(resetRoot.attributes), { 'data-reading-size': '112' });
    // Without storage the page still opens in the usual text.
    const root = element();
    vm.runInNewContext(scripts[0], {
      document: { documentElement: root },
      get localStorage() {
        throw new Error('blocked');
      },
      JSON,
    });
    assert.equal(root.attributes.size, 0);
  }
});

test('the blog and the wiki share each choice and keep those from before', async (t) => {
  let cookie = '';
  const site = async (name, saved) => {
    const storage = new Map(saved ? [[textSettingsKey, saved]] : []);
    const globals = {
      window: { location: { hostname: name + '.nymphilia.com' } },
      document: {
        documentElement: element(),
        get cookie() {
          return cookie;
        },
        set cookie(value) {
          cookie = value.split(';')[0];
        },
      },
      localStorage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: (key) => storage.delete(key),
      },
    };
    let visits = 0;
    /** A page of the site, opened anew. */
    return async () => {
      for (const key of Object.keys(globals)) t.after(() => delete globalThis[key]);
      Object.assign(globalThis, globals);
      const url = `../src/content/reader/textSettings.ts?${name}${visits++}`;
      return (await import(url)).textSettings;
    };
  };
  const blog = await site('blog', '{"size":"112","font":"serif"}');
  const wiki = await site('wiki');
  (await wiki()).set({ paper: 'warm' });
  const mine = { ...usualText, size: '112', font: 'serif', paper: 'warm' };
  assert.deepEqual((await blog()).get(), mine);
  assert.deepEqual((await wiki()).get(), mine);
  (await wiki()).set({ size: '100' });
  assert.deepEqual((await blog()).get(), { ...mine, size: '100' });
  (await wiki()).set(usualText);
  assert.deepEqual((await blog()).get(), usualText);
});

test('the styles know every setting except the usual ones', () => {
  const css = read('src/styles/global.css') + '\n' + read('src/content/reader/reader.css');
  const choices = {
    size: textSizes,
    spacing: lineSpacings,
    width: textWidths,
    paper: textPapers,
    font: textFonts,
  };
  for (const [key, values] of Object.entries(choices))
    for (const value of values)
      assert.equal(
        css.includes(`:root[data-reading-${key}='${value}']`),
        value !== usualText[key],
        `${key} ${value}`,
      );
});
