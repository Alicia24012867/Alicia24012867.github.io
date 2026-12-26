import { breeze } from '../components/petals/flight';
import { pointer, rest, wake, type Layer } from './air';
import type { canopyIn } from './canopy';
import { chipFor, type Swing } from './chip';
import { skyTime } from './clock';
import figure from './figure.webp';
import { asPainted, high, wide } from './framed';
import { lightAt } from './hours';
import { hold } from './umbrella';
import { weatherNow } from './weather';
import windMap from './wind.webp';

/**
 * The wind in the picture of the sky. Her hair and her ribbons wave in it and the clouds drift, while
 * she and the town stay as they are painted: over the picture it is drawn once more, bent a little
 * where the wind goes. It is the breeze that the petals ride on, and a pointer that passes her hair
 * stirs it.
 */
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
uniform vec4 clouds;   // how far on they are as they billow, and as they drift
void main() {
  look();
  float shown = smoothstep(.1, .9, length(goes) + sky * 4.);
  shown *= smoothstep(.052, .09, place.y / ${high}.);
  if (shown == 0.) discard;
  vec2 place = swung();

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

// The foreground and the moving picture underneath the light sample the same painted
// pixel. Its coverage goes with it. The light that reaches the figure shows through.
const foreground = `${sampling}
uniform sampler2D outline;
uniform vec2 light; // night theme, strength of the moon
void main() {
  look();
  vec2 p = swung();
  vec2 uv = p / vec2(${wide}., ${high}.);
  float alpha = 1. - texture(outline, uv).a;
  if (alpha <= 0.) discard;
  vec3 ink = at(p);
  if (light.x > 0.) {
    float grey = dot(ink, vec3(.213, .715, .072));
    ink = (mix(vec3(grey), ink, .76) - .5) * 1.06 + .5;
    ink *= mix(vec3(.49,.56,.75), vec3(.62,.68,.85), min(1., uv.y * 2.));
  }
  // A narrow highlight on the inside of the hair, never on the sky or ribbons.
  float crown = 1. - smoothstep(90., 200., length(p - vec2(1440., 93.)));
  float locks = smoothstep(430., 560., p.y) * (1. - smoothstep(690., 880., p.y));
  float rim = texture(outline, uv - vec2(1., 2.) / vec2(${wide}., ${high}.)).a - (1. - alpha);
  ink = mix(ink, vec3(.83,.92,1.), max(0.,rim) * max(crown, locks) * light.y * .38);
  colour = vec4(ink, 1.) * alpha;
}`;

/** Lets the wind blow through a picture, until the returned call. */
export async function blow(under: HTMLImageElement) {
  // Without it, offline for one, the picture stays as it is painted.
  const decoded = await under.decode().then(
    () => true,
    () => false,
  );
  if (!decoded) return;
  const textures = {
    wind: [windMap, { colorSpaceConversion: 'none' }],
    picture: [under.currentSrc],
  } as const;
  const [chip, front] = await Promise.all([
    chipFor('painting-wind', main, textures),
    chipFor('figure-wind', foreground, { ...textures, outline: [figure] }),
  ]);
  if (!chip || !front) {
    chip?.end();
    front?.end();
    return;
  }
  const { canvas } = chip;
  const scene = under.closest('.painted-sky')!;

  // Her umbrella is brought for the first drops, and put away after the last.
  type Canopy = Awaited<ReturnType<typeof canopyIn>>;
  let canopy: Canopy;
  let brought = false;
  let over = false;
  const bring = async (open: boolean) => {
    brought = true;
    const place = scene.querySelector<HTMLElement>('.umbrella')!;
    canopy = await import('./canopy').then(
      ({ canopyIn }) => canopyIn(place, open),
      () => undefined,
    );
    if (over) canopy?.end();
  };
  if (weatherNow().umbrella) await bring(true);
  // From here on it is up when she has opened it.
  hold(+!!canopy);

  // How many pixels of the page there are to one of the picture, and where the canvas begins on it.
  let scale = 1;
  let from = { x: 0, y: 0 };
  const measure = new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    const { left, top, across, down, ...one } = asPainted(under);
    scale = one.scale;
    from = { x: left, y: top };
    chip.lay([left, top, across, down]);
    // Even at the peak of a gust her hair stays to the right of x=900. Skip
    // the open sky on wide screens, without changing the sampling scale.
    const skip = Math.max(0, Math.floor((900 - left) * scale));
    front.canvas.style.width = `calc(100% - ${skip}px)`;
    front.lay([left + skip / scale, top, across - skip / scale, down]);
  });
  measure.observe(canvas);

  let inSight = false;
  let waited = 0;
  let begun = 0;
  // How strong the wind is, from 0 in the calmest air to 1 in a gust and more in a storm, and how far
  // on the waves are.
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

    const swing: Swing = {
      hair: [hairOn, hairOn * 2.3, waves, leans],
      ribbon: [ribbonOn, ribbonOn * 2.1, waves, leans],
      stir: [push.x, push.y, push.atX, push.atY],
    };
    chip.tell('clouds', [time * 0.3, time * -0.37, time * 0.26, time / 20]);
    chip.draw(swing);
    const night = document.documentElement.dataset.theme === 'night';
    front.tell('light', [+night, night ? 1 : lightAt(skyTime().hours).night]);
    front.draw(swing);
    if (spell.umbrella && !brought) void bring(false);
    if (canopy && !canopy.draw(by, time, strength, swing)) {
      canopy.end();
      canopy = undefined;
      brought = false;
    }
    return true;
  };
  const watch = new IntersectionObserver(([entry]) => {
    inSight = entry.isIntersecting;
    if (inSight) wake(layer);
  });
  watch.observe(canvas);
  // Right over the picture, and under the light on it.
  under.parentElement!.after(canvas);
  scene.querySelector('.moving-figure')!.append(front.canvas);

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
  return end;
}
