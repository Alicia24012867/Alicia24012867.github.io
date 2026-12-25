#!/usr/bin/env node
/**
 * The star page's own share card: the page itself, photographed on one winter night.
 *
 *   npm run dev
 *   npm run share:sky [http://127.0.0.1:5173]
 *
 * Its words are laid out as on the other cards (render_card.py), at four fifths of their size on
 * a page that is as much smaller, so that the stars are large enough for a small preview.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { openBrowser } from '../chrome.mjs';
import { published } from '../../src/config/sites.mjs';
import { webRoot } from '../content/paths.mjs';
import { skyCard } from './spec.mjs';

const site = process.argv[2] || 'http://127.0.0.1:5173';
const night = '2026-12-23T21:42:00+08:00';
const width = 960;
const height = 504;

const clock = `{
  const Real = Date;
  const ahead = Real.parse('${night}') - Real.now();
  window.Date = class extends Real {
    constructor(...when) {
      if (when.length) super(...when);
      else super(Real.now() + ahead);
    }
    static now() {
      return Real.now() + ahead;
    }
  };
  localStorage.setItem('alicia-sky-theme', 'night');
}`;
const style = `
  .star-site { --horizon: 456px !important; }
  .site-header, .star-words, .star-tools, .star-compass, .star-note, .site-footer > * {
    display: none !important;
  }
  .card { position: absolute; inset: 0 0 auto; z-index: 9; height: ${height}px; color: #dceafa;
    background: linear-gradient(90deg, #0a1434f5, #0a1434eb 32%, #0a143480 45%, #0a143400 60%); }
  .card > * { position: absolute; left: 57.6px; margin: 0; white-space: nowrap; }
  .card small { top: 70px; padding-left: 30px; color: #a9c6ec; font-size: 13.6px; letter-spacing: 0.14em; }
  .card small::before { content: ''; position: absolute; top: 50%; left: 0; width: 19px; border-top: 1px solid; }
  .card h1 { top: 112px; color: #eef6ff; font: italic 500 66px/1.25 var(--font-display); }
  .card h1 i { color: #88b8df; }
  .card p { top: 214px; color: #c6d8f0; font-size: 16.6px; line-height: 1.62; }
  .card hr { top: 402px; width: 497px; border: 0; border-top: 1px solid #a9c6ec4d; }
  .card b { top: 411px; font: italic 500 20px/1.5 var(--font-display); }
  .card em { top: 415px; width: 497px; color: #a9c6ec; font-size: 13.6px; font-style: normal; text-align: right; }
`;
const words = `<small>ALICIA'S SKY</small><h1>Look up<i>.</i></h1>
  <p>The real stars over you at this very minute,<br />and among them a constellation<br />of everything written here.</p>
  <hr /><b>Alicia</b><em>${new URL(published.home).host}/sky</em>`;
const compose = `(async () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(style)} }));
  document.body.append(Object.assign(document.createElement('div'), { className: 'card', innerHTML: ${JSON.stringify(words)} }));
  await document.fonts.ready;
  await new Promise((done) => setTimeout(done, 1500));
})()`;

const browser = await openBrowser({ size: `${width},${height}` });
try {
  const { targetInfos } = await browser.send('Target.getTargets');
  const { targetId } = targetInfos.find(({ type }) => type === 'page');
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => browser.send(method, params, sessionId);
  await page('Page.enable');
  await page('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2.5,
    mobile: false,
  });
  await page('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Taipei' });
  // Nothing moves, nothing is in between.
  await page('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await page('Page.addScriptToEvaluateOnNewDocument', { source: clock });
  const loaded = browser.next('Page.loadEventFired');
  await page('Page.navigate', { url: new URL('/sky/', site).href });
  await loaded;
  await page('Runtime.evaluate', { expression: compose, awaitPromise: true });
  const { data } = await page('Page.captureScreenshot', { format: 'png' });
  const card = await sharp(Buffer.from(data, 'base64'))
    .resize(1200, 630)
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
  fs.writeFileSync(path.join(webRoot, 'public', skyCard.relative), card);
  console.log(skyCard.relative + '  ' + Math.round(card.length / 1024) + ' KB');
} finally {
  browser.close();
}
