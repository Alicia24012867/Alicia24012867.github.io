import { high, wide } from './framed';

/**
 * Drawing on the graphics chip over the picture of the sky: the clouds and her hair in the wind
 * (wind.ts), and the umbrella between them (canopy.ts). Both begin with these lines, which tell the
 * place in the picture that a pixel shows.
 */

const head = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 seen;
out vec4 colour;

vec2 here() {
  return seen.xy + vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * seen.zw;
}
`;
const corners = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;

export type Picture = readonly [file: string, options?: ImageBitmapOptions];
type Pictures = Record<string, Picture>;
type Part = [x: number, y: number, width: number, height: number];

type Scheduler = { yield?: () => Promise<void> };
/** Yields back to the browser between heavy setup steps so no single task blocks a frame. */
export const nextTask = () => {
  const scheduler = (globalThis as { scheduler?: Scheduler }).scheduler;
  return scheduler?.yield ? scheduler.yield() : new Promise<void>((done) => setTimeout(done, 0));
};

// Deduplicates concurrent fetches of the same asset before the HTTP cache holds the first answer.
const fetching = new Map<string, Promise<Blob>>();
function fetchBlob(url: string): Promise<Blob> {
  const pending = fetching.get(url);
  if (pending) return pending;
  const promise = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error('Missing picture');
      return response.blob();
    })
    .finally(() => {
      fetching.delete(url);
    });
  fetching.set(url, promise);
  return promise;
}

export interface PicturePool {
  load(picture: Picture): Promise<ImageBitmap>;
  close(): void;
}

/** Shares fetched and off-thread decoded bitmaps across canvases until `close` frees them. */
export function sharePictures(): PicturePool {
  const decoded = new Map<string, Promise<ImageBitmap>>();
  const bitmaps: ImageBitmap[] = [];
  let closed = false;

  const remember = (promise: Promise<ImageBitmap>) => {
    promise.then(
      (bitmap) => {
        if (closed) bitmap.close();
        else bitmaps.push(bitmap);
      },
      () => {},
    );
    return promise;
  };

  return {
    load([file, options]) {
      const key = `${file}\0${options ? JSON.stringify(options) : ''}`;
      let bitmap = decoded.get(key);
      if (!bitmap) {
        // From the file and not from the image on the page, which would be decoded on this thread.
        bitmap = remember(fetchBlob(file).then((blob) => createImageBitmap(blob, options)));
        decoded.set(key, bitmap);
      }
      return bitmap;
    },
    close() {
      if (closed) return;
      closed = true;
      for (const bitmap of bitmaps) bitmap.close();
      bitmaps.length = 0;
    },
  };
}

interface ParallelCompile {
  readonly COMPLETION_STATUS_KHR: number;
}

/**
 * Readies a canvas of a class to be drawn on, with what is painted by `main` and the pictures it has,
 * by their names. There is none without a graphics chip, for a processor would have too much to do,
 * or without the pictures, offline for one. What `prepare` paints, once and as large as the picture,
 * is `cutout` in `main`.
 */
export async function chipFor(
  className: string,
  main: string,
  pictures: Pictures,
  prepare?: { main: string; pictures: Pictures },
  options?: { pool?: PicturePool; cancelled?: () => boolean },
) {
  const ownPool = !options?.pool;
  const pool = options?.pool ?? sharePictures();
  const stopped = () => !!options?.cancelled?.();

  const canvas = Object.assign(document.createElement('canvas'), { className });
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) {
    if (ownPool) pool.close();
    return;
  }

  // Start all fetches and off-thread decodes immediately so they overlap shader compilation.
  const queue = (files: Pictures) =>
    Object.entries(files).map(([name, picture]) => {
      const pending = pool.load(picture);
      // Avoid unhandled rejections if an earlier step cancels or fails before this entry is awaited.
      pending.catch(() => {});
      return [name, pending] as const;
    });
  const mainEntries = queue(pictures);
  const prepEntries = prepare ? queue(prepare.pictures) : [];
  const end = () => {
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as ParallelCompile | null;

  const startProgram = (fragment: string) => {
    const program = gl.createProgram();
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, corners],
      [gl.FRAGMENT_SHADER, head + fragment],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const finishProgram = async (program: WebGLProgram) => {
    if (parallel) {
      while (
        !stopped() &&
        !gl.isContextLost() &&
        !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
      )
        await new Promise((done) => setTimeout(done, 12));
    } else {
      await nextTask();
    }
    if (stopped() || gl.isContextLost() || !gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error('Could not link the sky');
    return program;
  };
  const texture = (unit: number) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return made;
  };
  const upload = async (
    program: WebGLProgram,
    entries: readonly (readonly [string, Promise<ImageBitmap>])[],
    start: number,
  ) => {
    const bitmaps = await Promise.all(
      entries.map(async ([name, pending]) => [name, await pending] as const),
    );
    const madeList: WebGLTexture[] = [];
    for (let index = 0; index < bitmaps.length; index++) {
      await nextTask();
      if (stopped() || gl.isContextLost()) throw new Error('Cancelled');
      const [name, bitmap] = bitmaps[index]!;
      const unit = start + index;
      const made = texture(unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
      madeList.push(made);
    }
    return madeList;
  };

  let program: WebGLProgram;
  try {
    // Begin compiling both programs up front so the driver works on them while bitmaps decode.
    const onceProgram = prepare ? startProgram(prepare.main) : undefined;
    const mainProgram = startProgram(main);

    if (prepare && onceProgram) {
      // Unit zero keeps the cutout. The pictures it came from can go after this one drawing.
      const once = await finishProgram(onceProgram);
      gl.useProgram(once);
      const sources = await upload(once, prepEntries, 1);
      await nextTask();
      if (stopped() || gl.isContextLost()) return end();
      const cutout = texture(0);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, high);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cutout, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return end();
      gl.viewport(0, 0, wide, high);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(frame);
      gl.deleteProgram(once);
      for (const source of sources) gl.deleteTexture(source);
    }
    program = await finishProgram(mainProgram);
    gl.useProgram(program);
    if (prepare) gl.uniform1i(gl.getUniformLocation(program, 'cutout'), 0);
    await upload(program, mainEntries, prepare ? 1 : 0);
    await nextTask();
    if (stopped() || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return end();
  } catch {
    end();
    return;
  } finally {
    if (ownPool) pool.close();
  }

  const places = new Map<string, WebGLUniformLocation | null>();
  /** Sets one of the numbers that it is painted by. */
  const tell = (name: string, numbers: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    gl[`uniform${numbers.length as 1 | 2 | 3 | 4}fv`](places.get(name)!, numbers);
  };
  return {
    canvas,
    tell,
    /** Says which part of the picture the canvas lies over. */
    lay(part: Part, width = canvas.clientWidth, height = canvas.clientHeight) {
      if (!width || !height) return;
      // Never draw at a higher resolution than the screen shows, or more pixels than the picture has.
      const dpr = window.devicePixelRatio || 1;
      const density = Math.min(dpr, Math.max(1, part[2] / width));
      const w = Math.min(Math.round(width * dpr), Math.round(width * density));
      const h = Math.min(Math.round(height * dpr), Math.round(height * density));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      tell('size', [w, h]);
      tell('seen', part);
    },
    draw() {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // It is shown from the first drawing on (painted.css).
      if (!canvas.hasAttribute('data-blows')) canvas.dataset.blows = '';
    },
    end,
    lost: () => gl.isContextLost(),
  };
}
