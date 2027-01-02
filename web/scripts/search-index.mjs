import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decodeHTML } from 'entities';
import { webRoot } from './content/paths.mjs';
import { extraPages } from './content/search.mjs';
import { plainText } from './content/text.mjs';

async function homePage(root, route) {
  const html = await readFile(path.join(root, route, 'index.html'), 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
  const about = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1];
  if (!title || main === undefined) throw new Error('Missing title or main in ' + route);
  const text = plainText(main.replace(/<\/(?:p|div|li|h[1-6]|section)>/g, '$& '), [
    'script',
    'style',
    'template',
    'button',
    'svg',
  ]);
  return {
    path: route,
    title: decodeHTML(title).replace(/ · Alicia$/, ''),
    ...(about && { about: decodeHTML(about) }),
    ...(text && { text }),
  };
}

export async function joinSearch(root) {
  const file = (site) => path.join(root, site, 'search.json');
  const index = {};
  const sides = ['blog', 'wiki', 'docs'];
  for (const site of sides) {
    const part = JSON.parse(await readFile(file(site), 'utf8'))[site];
    if (!Array.isArray(part)) throw new Error('Missing ' + site + ' in ' + file(site));
    index[site] = part;
  }
  index.home = await Promise.all(extraPages.map((route) => homePage(root, route)));
  const data = JSON.stringify(index);
  await Promise.all([...sides, ''].map((site) => writeFile(file(site), data)));
}

if (import.meta.main) await joinSearch(path.join(webRoot, 'dist'));
