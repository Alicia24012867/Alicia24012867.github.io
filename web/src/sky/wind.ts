import { breeze } from '../components/petals/flight';
import { pointer, rest, wake, type Layer } from './air';
import behind from './behind.webp?url';
import type { canopyIn } from './canopy';
import { chipFor, nextTask, sharePictures } from './chip';
import figure from './figure.webp?url';
import { asPainted, high, wide } from './framed';
import { hold } from './umbrella';
import { weatherNow } from './weather';
import windMap from './wind.webp?url';

/**
 * The wind in the picture of the sky. The sky behind her stands still but for its clouds, on one
 * canvas (`main`); she is cut out of the picture once (`separate`) and waves in front of it on
 * another (`foreground`), so that her hair bends nothing but itself. It is the breeze that the petals
 * ride on, and a pointer that passes her hair stirs it.
 */

// What swings to a place, by a map of what moves in the picture and how (scripts/wind.py).
const motion = `
uniform sampler2D wind;
uniform vec4 hair;     // how far on two waves in her hair are, how strong, and how it leans
uniform vec4 ribbon;   // the same for the ribbons
uniform vec4 stir;     // a push by the pointer, and where
vec2 place, goes;
float isRibbon, along;
void look() {
  place = here();
  vec2 spot = vec2(clamp(place.x / ${wide}., .002, .998) * .5, place.y / ${high}.);
  vec3 one = texture(wind, spot).rgb, two = texture(wind, spot + vec2(.5, 0)).rgb;
  goes = (one.xy - .50196) * 32.13;
  isRibbon = one.b;
  along = atan(two.g - .50196, two.r - .50196);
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

const sampling = `
uniform sampler2D picture;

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

`;
const main = `${sampling}
uniform sampler2D wind, behind;
uniform vec4 clouds;   // how far on they are as they billow, and as they drift
void main() {
  vec2 place = here();
  vec2 uv = place / vec2(${wide}., ${high}.);
  vec4 plate = texture(behind, uv);
  float sky = texture(wind, vec2(.5 + .5 * clamp(uv.x, .002, .998), uv.y)).b;
  float shown = smoothstep(.1, .9, sky * 4.) * smoothstep(.052, .09, uv.y);
  if (shown == 0. || plate.a == 1.) {
    colour = plate;
    return;
  }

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
  colour = plate + (1. - plate.a) * colour;
}`;

// At the original resolution, her edge is drawn anew in her own colours: the painted one is hardly
// wider than a pixel and has daylight in it, which would glow against any other sky. The line
// fades toward the tips: those, and the loose hairs, only lose what the sky gave to them.
// Texture rows run from the top of the picture, including in this offscreen drawing.
const separate = `
uniform sampler2D picture, behind, outline;
// The outline keeps .28 of each pixel of hers, and the rest only within it (scripts/sky_figure.py).
float cover(ivec2 pixel) {
  return clamp((1. - texelFetch(outline, pixel, 0).a) / .72, 0., 1.);
}
void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  vec3 paint = texelFetch(picture, pixel, 0).rgb;
  float a = cover(pixel);
  if (a == 1.) {
    colour = vec4(paint, 1);
    return;
  }
  vec4 solid = vec4(0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 other = clamp(pixel + ivec2(x, y), ivec2(0), ivec2(${wide - 1}, ${high - 1}));
    solid += vec4(texelFetch(picture, other, 0).rgb, 1) * smoothstep(.9, 1., cover(other))
      / float(1 + x * x + y * y);
  }
  vec4 plate = texelFetch(behind, pixel, 0);
  vec3 sky = plate.rgb + (1. - plate.a) * paint;
  vec3 beside = solid.a > 0. ? solid.rgb / solid.a : vec3(1);
  vec4 bare = vec4(min(clamp(paint - (1. - a) * sky, 0., a), beside * a), a);
  float whole = min(1., a / .28);
  float within = clamp((a - .28) / .72, 0., 1.);
  vec3 line = beside * mix(vec3(.62, .56, .78), vec3(1), within);
  vec4 lined = vec4(min(clamp(paint - (1. - whole) * sky, 0., whole), line * whole), whole);
  colour = mix(bare, lined, smoothstep(.4, 1., solid.a));
}`;

const foreground = `${motion}
uniform sampler2D cutout;
uniform float night;
void main() {
  look();
  vec2 uv = swung() / vec2(${wide}., ${high}.);
  colour = texture(cutout, uv);
  if (night > 0.) {
    float grey = dot(colour.rgb, vec3(.213, .715, .072));
    float middle = .5 * colour.a;
    vec3 ink = (mix(vec3(grey), colour.rgb, .76) - middle) * 1.06 + middle;
    colour.rgb = ink * mix(vec3(.49,.56,.75), vec3(.62,.68,.85), min(1., uv.y * 2.));
  }
  colour.rgb = clamp(colour.rgb, 0., colour.a);
}`;

/** Lets the wind blow through a picture, until the returned call. */
export async function blow(under: HTMLImageElement) {
  // Without it, offline for one, the picture stays as it is painted.
  const decoded = await under.decode().then(
    () => true,
    () => false,
  );
  if (!decoded || !under.isConnected) return;
  const wind = [windMap, { colorSpaceConversion: 'none' }] as const;
  const textures = {
    behind: [behind, { premultiplyAlpha: 'premultiply' }],
    picture: [under.currentSrc],
  } as const;
  const pool = sharePictures();
  const cancelled = () => !under.isConnected;
  let chip: Awaited<ReturnType<typeof chipFor>>;
  let front: Awaited<ReturnType<typeof chipFor>>;
  try {
    // Fetch and decode each texture once in the shared pool, and open the two WebGL contexts in
    // separate tasks so start-up never forms a long main-thread block.
    const chipPending = chipFor('painting-wind', main, { wind, ...textures }, undefined, {
      pool,
      cancelled,
    });
    await nextTask();
    if (cancelled()) {
      (await chipPending)?.end();
      return;
    }
    const frontPending = chipFor(
      'figure-wind',
      foreground,
      { wind },
      { main: separate, pictures: { ...textures, outline: [figure] } },
      { pool, cancelled },
    );
    [chip, front] = await Promise.all([chipPending, frontPending]);
  } finally {
    pool.close();
  }
  if (!chip || !front) {
    chip?.end();
    front?.end();
    return;
  }
  const { canvas } = chip;
  const scene = under.closest('.painted-sky');
  if (!scene || !under.isConnected || chip.lost() || front.lost()) {
    chip.end();
    front.end();
    return;
  }

  // Her umbrella is brought for the first drops, and put away after the last.
  type Canopy = Awaited<ReturnType<typeof canopyIn>>;
  let canopy: Canopy;
  let brought = false;
  let over = false;
  const bring = async (open: boolean) => {
    brought = true;
    const place = scene.querySelector<HTMLElement>('.umbrella')!;
    canopy = await import('./canopy').then(
      ({ canopyIn }) => canopyIn(place, open, end),
      () => undefined,
    );
    if (over) canopy?.end();
    // The still umbrella, in its place, has her outline cut out of it: her hair must not leave that.
    else if (!canopy) end();
  };

  // How many pixels of the page there are to one of the picture, and where the canvas begins on it.
  let scale = 1;
  let from = { x: 0, y: 0 };
  let sized = false;
  const measure = new ResizeObserver((entries) => {
    const { width, height } = entries[entries.length - 1]!.contentRect;
    const w = Math.round(width);
    const h = Math.round(height);
    if (!w || !h) return;
    const { left, top, across, down, ...one } = asPainted(under);
    scale = one.scale;
    from = { x: left, y: top };
    chip.lay([left, top, across, down], w, h);
    // Even at the peak of a gust her hair stays to the right of x=900. Skip
    // the open sky on wide screens, without changing the sampling scale.
    const skip = Math.max(0, Math.floor((900 - left) * scale));
    front.canvas.style.width = `calc(100% - ${skip}px)`;
    front.lay([left + skip / scale, top, across - skip / scale, down], Math.max(1, w - skip), h);
    sized = true;
    if (inSight) wake(layer);
  });

  let inSight = false;
  let waited = 0;
  let begun = 0;
  let lastNight: boolean | undefined;
  // How strong the wind is, from 0 in the calmest air to 1 in a gust and more in a storm, and how far
  // on the waves are.
  let strength = 0;
  let hairOn = 0;
  let ribbonOn = 0;
  // How far the pointer has pushed her hair, how fast that swings back, and where it is.
  const push = { x: 0, y: 0, vx: 0, vy: 0, atX: 0, atY: 0 };

  const layer: Layer = (dt, time) => {
    if (!inSight || !sized) return false;
    // Thirty times a second are enough for this.
    waited += dt;
    if (waited < 0.026) return true;
    const by = Math.min(waited, 0.05);
    waited = 0;
    begun += by;
    const spell = weatherNow();
    const wind = (breeze(time) * (spell.wind ?? 1) - 12) / 56;
    strength += (Math.min(1.8, Math.max(0, wind)) - strength) * (1 - Math.exp(-by / 0.5));
    hairOn += by * (1.05 + strength * 1.05);
    ribbonOn += by * (3.1 + strength * 3.4);
    // It rises from the picture as it is painted.
    const rises = Math.min(1, begun / 3) ** 2;
    const [waves, leans] = [rises * (0.46 + strength * 0.58), rises * strength * 0.35];

    if (Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20) {
      const box = canvas.getBoundingClientRect();
      const near = 1 - Math.exp(-by / 0.09);
      push.atX += ((pointer.x - box.left) / scale + from.x - push.atX) * near;
      push.atY += ((pointer.y - box.top) / scale + from.y - push.atY) * near;
      push.vx += (pointer.vx / scale) * by;
      push.vy += (pointer.vy / scale) * by;
    }
    push.vx -= (push.x * 58 + push.vx * 4.6) * by;
    push.vy -= (push.y * 58 + push.vy * 4.6) * by;
    push.x = Math.min(18, Math.max(-18, push.x + push.vx * by));
    push.y = Math.min(18, Math.max(-18, push.y + push.vy * by));

    front.tell('hair', [hairOn, hairOn * 2.3, waves, leans]);
    front.tell('ribbon', [ribbonOn, ribbonOn * 2.1, waves, leans]);
    front.tell('stir', [push.x, push.y, push.atX, push.atY]);
    chip.tell('clouds', [time * 0.3, time * -0.37, time * 0.26, time / 20]);
    chip.draw();
    const night = document.documentElement.dataset.theme === 'night';
    if (night !== lastNight) {
      lastNight = night;
      front.tell('night', [+night]);
    }
    front.draw();
    if (spell.umbrella && !brought) void bring(false);
    if (canopy && !canopy.draw(by, time, strength)) {
      canopy.end();
      canopy = undefined;
      brought = false;
    }
    return true;
  };
  const watch = new IntersectionObserver((entries) => {
    inSight = entries[entries.length - 1]!.isIntersecting;
    if (inSight && sized) wake(layer);
    else if (!inSight) rest(layer);
  });
  const end = () => {
    if (over) return;
    over = true;
    rest(layer);
    measure.disconnect();
    watch.disconnect();
    canopy?.end();
    hold();
    front.end();
    chip.end();
  };
  // Whoever takes the graphics chip away leaves the picture as it is painted.
  front.canvas.addEventListener('webglcontextlost', end, { once: true });
  canvas.addEventListener('webglcontextlost', end, { once: true });
  if (weatherNow().umbrella) await bring(true);
  if (over) return;
  hold(+!!canopy);
  measure.observe(canvas);
  watch.observe(canvas);
  // Right over the picture, and under the light on it.
  under.parentElement!.after(canvas);
  scene.querySelector('.moving-figure')!.append(front.canvas);

  return end;
}
