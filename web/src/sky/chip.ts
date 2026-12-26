import { high, wide } from './framed';

/**
 * Drawing on the graphics chip over the picture of the sky: what the wind moves in it (wind.ts), and
 * the umbrella behind her hair (canopy.ts). Both begin with these lines, which tell what swings to a
 * place, by a map of what moves in the picture and how (scripts/wind.py).
 */
const head = `#version 300 es
precision highp float;
uniform sampler2D wind;
uniform vec2 size;     // of the canvas, in its own pixels
uniform vec4 seen;     // the part of the picture in it: where that begins, and how large it is
uniform vec4 hair;     // how far on two waves in her hair are, how strong, and how it leans
uniform vec4 ribbon;   // the same for the ribbons
uniform vec4 stir;     // a push by the pointer, and where
out vec4 colour;

vec2 place, goes;
float isRibbon, along, sky;
void look() {
  place = seen.xy + vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * seen.zw;
  vec2 spot = vec2(clamp(place.x / ${wide}., .002, .998) * .5, place.y / ${high}.);
  vec3 one = texture(wind, spot).rgb, two = texture(wind, spot + vec2(.5, 0)).rgb;
  goes = (one.xy - .50196) * 32.13;
  isRibbon = one.b;
  along = atan(two.g - .50196, two.r - .50196);
  sky = two.b;
}
// The waves run along each lock to its end.
vec2 swung() {
  vec2 waves = cos(vec2(along) - vec2(hair.x, ribbon.x));
  waves += .34 * cos(2. * along - vec2(hair.y, ribbon.y));
  vec2 swings = waves * vec2(hair.z, ribbon.z) + vec2(hair.w, ribbon.w);
  vec2 from = place - goes * mix(swings.x, swings.y, isRibbon);
  vec2 off = from - stir.zw;
  return from - length(goes) / 11. * stir.xy * exp(-dot(off, off) / 36e3);
}
`;
const corners = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;

/** How her hair and her ribbons swing at a moment, in the numbers above. */
export type Swing = Record<'hair' | 'ribbon' | 'stir', number[]>;
type Part = [x: number, y: number, width: number, height: number];

/**
 * Readies a canvas of a class to be drawn on, with what is painted by `main` and the pictures it has,
 * by their names. There is none without a graphics chip, for a processor would have too much to do,
 * or without the pictures, offline for one.
 */
export async function chipFor(
  className: string,
  main: string,
  pictures: Record<string, readonly [file: string, options?: ImageBitmapOptions]>,
) {
  const canvas = Object.assign(document.createElement('canvas'), { className });
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  const bitmaps = await Promise.all(
    Object.values(pictures).map(async ([file, options]) =>
      createImageBitmap(await (await fetch(file)).blob(), options),
    ),
  ).catch(() => undefined);
  if (!bitmaps) return;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, corners],
    [gl.FRAGMENT_SHADER, head + main],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  bitmaps.forEach((bitmap, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    bitmap.close();
    gl.uniform1i(gl.getUniformLocation(program, Object.keys(pictures)[unit]!), unit);
  });

  const places = new Map<string, WebGLUniformLocation | null>();
  /** Sets one of the numbers that it is painted by. */
  const tell = (name: string, numbers: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    gl[`uniform${numbers.length as 2 | 3 | 4}fv`](places.get(name)!, numbers);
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
    draw(swing: Swing) {
      for (const [name, numbers] of Object.entries(swing)) tell(name, numbers);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // It is shown from the first drawing on (painted.css).
      if (!canvas.hasAttribute('data-blows')) canvas.dataset.blows = '';
    },
    end() {
      canvas.remove();
      // Its memory goes at once, not when the browser comes round to it.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
