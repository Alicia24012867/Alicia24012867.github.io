#!/usr/bin/env node
/**
 * Render one share card per published article from the blue-sky key visual.
 *
 *   node scripts/share/cards.mjs           # render every card under public/images/share
 *   node scripts/share/cards.mjs --check   # only report missing or outdated cards
 *
 * Cards are committed so builds, tests and CI never need Pillow or a CJK font.
 * The file name carries a digest of the card text, so a renamed or reworded
 * article is reported instead of silently sharing an old picture.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { buildDocumentCatalog } from '../documents/catalog.mjs';
import { buildArticleCatalog } from '../content/catalog.mjs';
import { repoRoot, webRoot } from '../content/paths.mjs';
import {
  articleCard,
  cardCollections,
  CARD_FORMAT,
  cardSites,
  SHARE_DIRECTORY,
  siteCard,
  SKY_IMAGE,
  skyCard,
  skyDigest,
} from './spec.mjs';

const publicRoot = path.join(webRoot, 'public');
const renderer = path.join(import.meta.dirname, 'render_card.py');
const check = process.argv.includes('--check');
const imageFile = /\.(?:png|jpe?g|webp)$/i;

function collectCards() {
  const sky = skyDigest(publicRoot);
  const cards = [];
  for (const collection of cardCollections) {
    const root = path.join(repoRoot, collection.directory);
    const catalog =
      collection.id === 'docs'
        ? buildDocumentCatalog(root)
        : buildArticleCatalog(root, undefined, { collection: collection.id });
    for (const article of catalog.articles)
      cards.push({
        article,
        collection,
        ...articleCard(article, collection.id, { publicRoot, sky }),
      });
  }
  return { cards, sites: cardSites.map((site) => siteCard({ publicRoot, sky, site })) };
}

function readTree(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? readTree(file) : [file];
  });
}

/** Remove rendered cards that no published article points at any more, then emptied folders. */
function pruneStale(keep) {
  const shareRoot = path.join(publicRoot, SHARE_DIRECTORY);
  const files = readTree(shareRoot);
  const removed = files.filter((file) => imageFile.test(file) && !keep.has(file));
  for (const file of removed) fs.rmSync(file);
  // Parents count too: clearing a nested folder can leave its parent empty. Each walk
  // stops at the share root or at a folder another file already reached.
  const directories = new Set();
  for (const file of files)
    for (let directory = path.dirname(file); !directories.has(directory); ) {
      directories.add(directory);
      if (directory === shareRoot) break;
      directory = path.dirname(directory);
    }
  // Deeper paths are longer, so children are removed before their parents.
  for (const directory of [...directories].sort((a, b) => b.length - a.length))
    if (fs.existsSync(directory) && !fs.readdirSync(directory).length) fs.rmdirSync(directory);
  return removed;
}

const { cards, sites } = collectCards();
const stars = path.join(publicRoot, skyCard.relative);
const missing = [...cards, ...sites].filter((card) => !fs.existsSync(card.file));

if (check) {
  const required = missing.filter((card) => card.collection?.id !== 'docs');
  for (const card of missing)
    if (card.collection?.id === 'docs')
      console.warn(card.relative + '：暂用站点分享图，可运行 npm run share:cards 生成');
  if (required.length) {
    console.error('分享图缺失或已过期，请运行 npm run share:cards：');
    for (const card of required) console.error('  - ' + card.relative);
    process.exit(1);
  }
  if (!fs.existsSync(stars)) {
    console.error('缺少星图页的分享图 ' + skyCard.relative + '，请运行 npm run share:sky');
    process.exit(1);
  }
  console.log('分享图检查通过：' + cards.length + ' 篇文章 + 四个站点的首页 + 星图页');
  process.exit(0);
}

const python = process.env.SHARE_PYTHON || 'python3';
const probe = spawnSync(python, ['-c', 'import PIL; print(PIL.__version__)'], { encoding: 'utf8' });
if (probe.status !== 0)
  throw new Error(
    '分享图生成需要 Python 3 与 Pillow（' +
      python +
      ' -m pip install Pillow），也可以用 SHARE_PYTHON 指定解释器',
  );

const request = {
  background: path.join(publicRoot, SKY_IMAGE),
  format: CARD_FORMAT,
  jobs: [...cards, ...sites].map((card) => ({ output: card.file, ...card.spec })),
};
const render = spawnSync(python, [renderer], {
  input: JSON.stringify(request),
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});
if (render.status !== 0) {
  process.stderr.write(render.stderr || '');
  throw new Error('分享图渲染失败，请检查上面的 Python 错误信息');
}
const rendered = new Map(JSON.parse(render.stdout).cards.map((card) => [card.output, card.bytes]));
const keep = new Set([...request.jobs.map((job) => job.output), stars]);
const removed = pruneStale(keep);
console.log('Pillow ' + probe.stdout.trim() + ' · ' + cards.length + ' 篇文章 + 四个站点的首页');
for (const card of [...cards, ...sites]) {
  const label = card.article ? card.article.title : card.spec.title;
  console.log(
    '  ' + card.relative + '  ' + Math.round(rendered.get(card.file) / 1024) + ' KB  · ' + label,
  );
}
for (const file of removed) console.log('  已删除过期分享图 ' + path.relative(publicRoot, file));
