import { breeze } from '../components/petals/flight';
import { pointer, rest, wake, type Layer } from './air';
import windMap from './wind.webp';

/**
 * The wind in the picture of the sky. Her hair and her ribbons wave in it and the clouds drift, while
 * she and the town stay as they are painted: over the picture it is drawn once more, bent a little
 * where the wind goes, by a map of what moves there and how (scripts/wind.py). It is the breeze that
 * the petals ride on, and a pointer that passes her hair stirs it.
 */

/** The size of the picture that its places are told in, that of the picture the map was made on. */
const wide = 2000;
const high = 1333;

const corners = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;
const paint = `#version 300 es
precision highp float;
uniform sampler2D picture, wind;
uniform vec2 size;     // of the canvas, in its own pixels
uniform vec4 seen;     // the part of the picture in it: where that begins, and how large it is
uniform vec4 hair;     // how far on two waves in her hair are, how strong, and how it leans
uniform vec4 ribbon;   // the same for the ribbons
uniform vec4 stir;     // a push by the pointer, and where
uniform vec4 clouds;   // how far on they are as they billow, and as they drift
out vec4 colour;

// The picture between its pixels, as sharp as at them (Catmull-Rom).
vec3 at(vec2 place) {
  vec2 pixels = vec2(textureSize(picture, 0));
  vec2 spot = place / vec2(${wide}, ${high}) * pixels;
  vec2 middle = floor(spot - .5) + .5, f = spot - middle;
  vec2 before = f * (f * (1. - .5 * f) - .5), after = f * f * (.5 * f - .5);
  vec2 second = f * (.5 + f * (2. - 1.5 * f)), both = 1. - before - after;
  vec2 a = (middle - 1.) / pixels, b = (middle + second / both) / pixels;
  vec2 c = (middle + 2.) / pixels;
  vec4 sum = vec4(texture(picture, b).rgb, 1) * both.x * both.y;
  sum += vec4(texture(picture, vec2(b.x, a.y)).rgb, 1) * both.x * before.y;
  sum += vec4(texture(picture, vec2(a.x, b.y)).rgb, 1) * before.x * both.y;
  sum += vec4(texture(picture, vec2(c.x, b.y)).rgb, 1) * after.x * both.y;
  sum += vec4(texture(picture, vec2(b.x, c.y)).rgb, 1) * both.x * after.y;
  return sum.rgb / sum.a;
}

void main() {
  vec2 place = seen.xy + vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * seen.zw;
  vec2 spot = vec2(clamp(place.x / ${wide}., .002, .998) * .5, place.y / ${high}.);
  vec3 one = texture(wind, spot).rgb, two = texture(wind, spot + vec2(.5, 0)).rgb;
  vec2 goes = (one.xy - .50196) * 32.13;
  float loose = length(goes), sky = two.b;
  float shown = smoothstep(.1, .9, loose + sky * 4.) * smoothstep(.052, .09, place.y / ${high}.);
  if (shown == 0.) discard;

  // The waves run along each lock to its end.
  float along = atan(two.g - .50196, two.r - .50196);
  vec2 waves = cos(vec2(along) - vec2(hair.x, ribbon.x));
  waves += .34 * cos(2. * along - vec2(hair.y, ribbon.y));
  vec2 swings = waves * vec2(hair.z, ribbon.z) + vec2(hair.w, ribbon.w);
  place -= goes * mix(swings.x, swings.y, one.b);
  vec2 off = place - stir.zw;
  place -= loose / 11. * stir.xy * exp(-dot(off, off) / 36e3);

  // The clouds swell and shrink a little, slowly.
  vec2 p = place / 1e3;
  place -= min(1., sky * 2.) * vec2(
    6. * sin(14. * p.x + 9. * p.y + clouds.x) + 3.5 * sin(23. * p.y - 8. * p.x + clouds.y),
    5. * sin(12. * p.x - 15. * p.y + clouds.z) + 3. * sin(21. * p.x + 6. * p.y - clouds.y));
  // The wisps high up go a way along themselves, over and over: while one picture of them starts
  // anew, unseen, the other is half way.
  float drifts = sky * 2. - 1.;
  if (drifts <= 0.) colour = vec4(at(place), 1) * shown;
  else {
    vec2 way = drifts * vec2(56, 23. * smoothstep(560., 400., place.y));
    float on = fract(clouds.w + .3 * sin(3.1 * p.x + 2.2 * p.y) + .24 * sin(2.3 * p.y - 5.2 * p.x));
    colour = vec4(mix(at(place - way * (on - .5)), at(place - way * (fract(on + .5) - .5)),
      abs(2. * on - 1.)), 1) * shown;
  }
}`;

/** The picture and its map, for the graphics chip. */
async function fetchPictures(under: HTMLImageElement) {
  await under.decode();
  const [picture, map] = await Promise.all(
    [under.currentSrc, windMap].map(async (file) => (await fetch(file)).blob()),
  );
  return Promise.all([
    createImageBitmap(picture),
    createImageBitmap(map, { colorSpaceConversion: 'none' }),
  ]);
}

/** Lets the wind blow through the picture, until the returned call. */
export async function blow(under: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'painting-wind';
  // Only where a graphics chip draws it: a processor would have too much to do.
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  // Without them, offline for one, the picture stays as it is painted.
  const pictures = await fetchPictures(under).catch(() => undefined);
  if (!pictures) return;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, corners],
    [gl.FRAGMENT_SHADER, paint],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  pictures.forEach((bitmap, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    bitmap.close();
  });
  const place = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(place('wind'), 1);
  const [size, seen, hair, ribbon, stir, clouds] = [
    'size',
    'seen',
    'hair',
    'ribbon',
    'stir',
    'clouds',
  ].map(place);

  // How many pixels of the page there are to one of the picture.
  let scale = 1;
  const measure = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width) return;
    // The picture covers its box from the place that its style names, and so does this.
    scale = Math.max(width / wide, height / high);
    const [x, y] = getComputedStyle(under).objectPosition.split(' ').map(parseFloat);
    // More pixels than the picture has would show no more of it.
    const density = Math.min(window.devicePixelRatio || 1, Math.max(1, 1 / scale));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    const [across, down] = [width / scale, height / scale];
    gl.uniform4f(seen, ((wide - across) * x) / 100, ((high - down) * y) / 100, across, down);
  });
  measure.observe(canvas);

  let inSight = false;
  let waited = 0;
  let begun = 0;
  // How strong the wind is, from 0 in the calmest air to 1 in a gust, and how far on the waves are.
  let strength = 0;
  let hairOn = 0;
  let ribbonOn = 0;
  // How far the pointer has pushed her hair, how fast that swings back, and where it is.
  const push = { x: 0, y: 0, vx: 0, vy: 0, atX: 0, atY: 0 };

  const layer: Layer = (dt, time) => {
    if (!inSight) return false;
    // Thirty times a second are enough for this.
    waited += dt;
    if (waited < 0.026) return true;
    const by = Math.min(waited, 0.05);
    waited = 0;
    begun += by;
    strength += ((breeze(time) - 12) / 56 - strength) * (1 - Math.exp(-by / 0.5));
    hairOn += by * (1.05 + strength * 1.05);
    ribbonOn += by * (3.1 + strength * 3.4);
    // It rises from the picture as it is painted.
    const rises = Math.min(1, begun / 3) ** 2;
    const [waves, leans] = [rises * (0.46 + strength * 0.58), rises * strength * 0.35];
    gl.uniform4f(hair, hairOn, hairOn * 2.3, waves, leans);
    gl.uniform4f(ribbon, ribbonOn, ribbonOn * 2.1, waves, leans);
    gl.uniform4f(clouds, time * 0.3, time * -0.37, time * 0.26, time / 20);

    if (Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20) {
      const box = canvas.getBoundingClientRect();
      const near = 1 - Math.exp(-by / 0.09);
      push.atX += ((pointer.x - box.left) / scale - push.atX) * near;
      push.atY += ((pointer.y - box.top) / scale - push.atY) * near;
      push.vx += (pointer.vx / scale) * by;
      push.vy += (pointer.vy / scale) * by;
    }
    push.vx -= (push.x * 58 + push.vx * 4.6) * by;
    push.vy -= (push.y * 58 + push.vy * 4.6) * by;
    push.x = Math.min(18, Math.max(-18, push.x + push.vx * by));
    push.y = Math.min(18, Math.max(-18, push.y + push.vy * by));
    gl.uniform4f(stir, push.x, push.y, push.atX, push.atY);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // There is something to show from the first drawing on.
    if (begun === by) canvas.dataset.blows = '';
    return true;
  };
  const watch = new IntersectionObserver(([entry]) => {
    inSight = entry.isIntersecting;
    if (inSight) wake(layer);
  });
  watch.observe(canvas);
  // Right over the picture, and under the light on it.
  under.parentElement!.after(canvas);

  const end = () => {
    rest(layer);
    measure.disconnect();
    watch.disconnect();
    canvas.remove();
    // Its memory goes at once, not when the browser comes round to it.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  // Whoever takes the graphics chip away leaves the picture as it is painted.
  canvas.addEventListener('webglcontextlost', end, { once: true });
  return end;
}
