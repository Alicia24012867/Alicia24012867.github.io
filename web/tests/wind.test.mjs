import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { high, wide } from '../src/sky/framed.ts';
import { moduleOn } from './site.mjs';

const sky = (file) => new URL(`../src/sky/${file}`, import.meta.url);

test('the cutout and its sky have a pixel for every pixel of the painting', async () => {
  for (const name of ['behind.webp', 'figure.webp']) {
    const { width, height, hasAlpha } = await sharp(await readFile(sky(name))).metadata();
    assert.deepEqual([width, height], [wide, high], name);
    assert.ok(hasAlpha, name);
  }
});

test('the light passes through the crescent and the little loop but catches the loose hair', async () => {
  const mask = await sharp(await readFile(sky('figure.webp')))
    .extractChannel('alpha')
    .raw()
    .toBuffer();
  assert.equal(mask[231 * wide + 1430], Math.round(0.28 * 255));
  assert.ok(mask[530 * wide + 1083] > 245);
  assert.ok(mask[620 * wide + 1005] > 245);
  assert.ok(mask[466 * wide + 1146] < 245);
});

test('the wind swings the figure alone and leaves the sky behind her', async () => {
  const wind = await readFile(sky('wind.ts'), 'utf8');
  const skyShader = wind.split('const main = ')[1].split('`;')[0];
  assert.match(skyShader, /texture\(behind,/);
  assert.doesNotMatch(skyShader, /swung\(|\$\{motion\}/);
  const figure = wind.split('const foreground = ')[1].split('`;')[0];
  assert.match(figure, /swung\(\)/);
  assert.match(figure, /texture\(cutout,/);
});

function stubGlobals(t, overrides) {
  for (const [key, value] of Object.entries(overrides)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
}

function fakeGl(log) {
  let lost = false;
  const polls = new WeakMap();
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    LINK_STATUS: 3,
    TEXTURE0: 10,
    TEXTURE_2D: 20,
    TEXTURE_WRAP_S: 21,
    TEXTURE_WRAP_T: 22,
    CLAMP_TO_EDGE: 23,
    TEXTURE_MIN_FILTER: 24,
    LINEAR: 25,
    RGBA: 26,
    RGBA8: 27,
    UNSIGNED_BYTE: 28,
    FRAMEBUFFER: 29,
    COLOR_ATTACHMENT0: 30,
    FRAMEBUFFER_COMPLETE: 31,
    TRIANGLES: 32,
    NO_ERROR: 0,
    getExtension(name) {
      if (name === 'KHR_parallel_shader_compile') return { COMPLETION_STATUS_KHR: 0x91b1 };
      if (name === 'WEBGL_lose_context') return { loseContext: () => (lost = true) };
      return null;
    },
    createProgram: () => ({}),
    createShader: () => ({}),
    shaderSource() {},
    compileShader() {},
    attachShader() {},
    deleteShader() {},
    linkProgram(program) {
      polls.set(program, 0);
    },
    getProgramParameter(program, param) {
      if (param === 0x91b1) {
        const count = (polls.get(program) ?? 0) + 1;
        polls.set(program, count);
        log.parallelPolls++;
        return count >= 2;
      }
      if (param === 3) return true;
      return null;
    },
    useProgram() {},
    deleteProgram() {},
    createTexture: () => ({}),
    activeTexture() {},
    bindTexture() {},
    texParameteri() {},
    texImage2D() {
      log.uploads++;
    },
    texStorage2D() {},
    deleteTexture() {},
    createFramebuffer: () => ({}),
    bindFramebuffer() {},
    framebufferTexture2D() {},
    checkFramebufferStatus: () => 31,
    deleteFramebuffer() {},
    getUniformLocation: (_program, name) => name,
    uniform1i() {},
    uniform1fv() {},
    uniform2fv() {},
    uniform3fv() {},
    uniform4fv() {},
    viewport() {},
    drawArrays() {},
    isContextLost: () => lost,
    getError: () => 0,
  };
  return gl;
}

test('wind textures are fetched and decoded once, compiled in parallel, and bounded to screen pixels', async (t) => {
  const fetches = [];
  const decodes = [];
  const closed = [];
  const log = { parallelPolls: 0, uploads: 0 };

  const makeCanvas = () => ({
    className: '',
    width: 0,
    height: 0,
    clientWidth: 0,
    clientHeight: 0,
    dataset: {},
    hasAttribute: () => false,
    remove() {},
    getContext: () => fakeGl(log),
  });

  stubGlobals(t, {
    document: { createElement: () => makeCanvas() },
    window: { devicePixelRatio: 2 },
    fetch: async (url) => {
      fetches.push(url);
      return { ok: true, blob: async () => ({ url }) };
    },
    createImageBitmap: async (source, options) => {
      decodes.push([source.url, options]);
      const bitmap = {
        source,
        close() {
          closed.push(bitmap);
        },
      };
      return bitmap;
    },
  });

  const { chipFor, sharePictures } = await moduleOn(t, 'home', '/src/sky/chip.ts');
  const pool = sharePictures();
  const wind = ['/assets/wind.webp', { colorSpaceConversion: 'none' }];
  const textures = {
    behind: ['/assets/behind.webp', { premultiplyAlpha: 'premultiply' }],
    picture: ['/images/summer-sky.avif'],
  };

  let chip;
  let front;
  try {
    [chip, front] = await Promise.all([
      chipFor('painting-wind', 'void main(){}', { wind, ...textures }, undefined, { pool }),
      chipFor(
        'figure-wind',
        'void main(){}',
        { wind },
        { main: 'void main(){}', pictures: { ...textures, outline: ['/assets/figure.webp'] } },
        { pool },
      ),
    ]);
  } finally {
    pool.close();
  }

  assert.ok(chip && front);
  // Each file is fetched and decoded once, though both canvases have it.
  assert.deepEqual(fetches.toSorted(), [
    '/assets/behind.webp',
    '/assets/figure.webp',
    '/assets/wind.webp',
    '/images/summer-sky.avif',
  ]);
  assert.equal(decodes.length, 4);
  assert.equal(closed.length, 4);
  // Parallel shader compile was polled across tasks for all three programs.
  assert.equal(log.parallelPolls, 6);
  assert.equal(log.uploads, 7);

  // Canvas backing store never exceeds screen pixels (width * dpr) or the source pixels shown.
  for (const [dpr, cssW, cssH, partW, partH] of [
    [1, 1440, 680, 2000, 944],
    [2, 1440, 680, 2000, 944],
    [3, 390, 470, 1106, 1333],
    [2, 2560, 1080, 2000, 844],
  ]) {
    globalThis.window.devicePixelRatio = dpr;
    chip.lay([0, 0, partW, partH], cssW, cssH);
    assert.ok(chip.canvas.width <= Math.round(cssW * dpr), `${dpr}x ${cssW}`);
    assert.ok(chip.canvas.height <= Math.round(cssH * dpr), `${dpr}x ${cssH}`);
  }
  chip.end();
  front.end();
});
