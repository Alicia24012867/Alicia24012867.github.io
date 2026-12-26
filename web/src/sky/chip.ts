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

type Pictures = Record<string, readonly [file: string, options?: ImageBitmapOptions]>;
type Part = [x: number, y: number, width: number, height: number];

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
) {
  const canvas = Object.assign(document.createElement('canvas'), { className });
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  const end = () => {
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  const programFor = (fragment: string) => {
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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Could not link the sky');
    gl.useProgram(program);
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
  const load = async (program: WebGLProgram, files: Pictures, start: number) =>
    Promise.all(
      Object.entries(files).map(async ([name, [file, options]], index) => {
        const response = await fetch(file);
        if (!response.ok) throw new Error('Missing picture');
        const bitmap = await createImageBitmap(await response.blob(), options);
        const unit = start + index;
        const made = texture(unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        bitmap.close();
        gl.uniform1i(gl.getUniformLocation(program, name), unit);
        return made;
      }),
    );

  let program: WebGLProgram;
  try {
    if (prepare) {
      // Unit zero keeps the cutout. The pictures it came from can go after this one drawing.
      const once = programFor(prepare.main);
      const sources = await load(once, prepare.pictures, 1);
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
    program = programFor(main);
    if (prepare) gl.uniform1i(gl.getUniformLocation(program, 'cutout'), 0);
    await load(program, pictures, prepare ? 1 : 0);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return end();
  } catch {
    end();
    return;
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
    lay(part: Part) {
      const { clientWidth: width, clientHeight: height } = canvas;
      // More pixels than the picture has would show no more of it.
      const density = Math.min(window.devicePixelRatio || 1, Math.max(1, part[2] / width));
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      tell('size', [canvas.width, canvas.height]);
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
