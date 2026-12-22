import { petals as settings } from '../../config/petals';
import { drawnAt } from '../../pages';
import {
  breeze,
  draught,
  drift,
  leftSky,
  letGo,
  nod,
  openBlossom,
  openness,
  opens,
  presence,
  rising,
  skyCount,
  skyPetal,
  starsFor,
  tossPetals,
  twinkle,
  unwinding,
  type Blossom,
  type Petal,
} from './flight';
import { drawPetal, drawSparkle, drawStamens, dyeOf, type Dye } from './paint';
import './petals.css';

/**
 * The petals on the page, drawn while there are any: over everything where the reader clicks,
 * and behind the words in the skies at the top of the pages. Loaded once the page has settled,
 * or by the first click.
 */

/** Something to draw each frame, for as long as it returns true. */
type Layer = (dt: number, time: number) => boolean;
const layers = new Set<Layer>();
let frame = 0;
let last = 0;
let time = 0;

// When the reader last moved anything.
let moved = 0;
const onMove = (event: Event) => {
  moved = event.timeStamp;
};
for (const type of ['pointermove', 'pointerdown', 'scroll', 'keydown'])
  window.addEventListener(type, onMove, { passive: true });

function tick(now: number) {
  frame = 0;
  const elapsed = now - last;
  // About 60 frames a second are plenty, however many the screen shows. A page that has been left
  // alone for a while makes do with half of them in its skies.
  const alone = now - moved > 12_000 && !layers.has(page);
  if (elapsed > (alone ? 26 : 9.5)) {
    last = now;
    const dt = Math.min(elapsed, 50) / 1000;
    time += dt;
    for (const layer of layers) if (!layer(dt, time)) layers.delete(layer);
    pointer.vx *= Math.exp(-dt / 0.12);
    pointer.vy *= Math.exp(-dt / 0.12);
  }
  if (layers.size) frame = requestAnimationFrame(tick);
}
function wake(layer: Layer) {
  layers.add(layer);
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

// Where the pointer is on the screen and how fast it moves: the air it drags along.
const pointer = { x: -1000, y: -1000, vx: 0, vy: 0, at: 0 };
window.addEventListener(
  'pointermove',
  (event) => {
    if (event.pointerType === 'touch') return;
    const dt = (event.timeStamp - pointer.at) / 1000;
    if (dt > 0 && dt < 0.1) {
      pointer.vx += ((event.clientX - pointer.x) / dt - pointer.vx) * 0.35;
      pointer.vy += ((event.clientY - pointer.y) / dt - pointer.vy) * 0.35;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.at = event.timeStamp;
  },
  { passive: true },
);

const atNight = () => document.documentElement.dataset.theme === 'night';
/** The colours of the theme and the time of day (sky/clock.ts), ready to paint with. */
const palettes: Partial<Record<'day' | 'evening' | 'night', Dye[]>> = {};
function colours(night: boolean) {
  const evening = document.documentElement.dataset.sky === 'evening';
  const time = night ? 'night' : evening ? 'evening' : 'day';
  return (palettes[time] ??= settings[time].map((hex) => dyeOf(hex, night)));
}
/** Canvas pixels to a CSS pixel; more than two are not worth drawing. */
const density = () => Math.min(2, window.devicePixelRatio || 1);

/* The blossoms and their petals, over the whole page. */

type Glint = { x: number; y: number; size: number; at: number; tone: number };
type Flower = Blossom & { tone: number; turn: number; glints: Glint[] };
let sheet: HTMLElement | undefined;
let flowers: Flower[] = [];
let loose: Petal[] = [];
/** A clock that strikes: the strokes it has left, and the seconds to the next. */
let striking: { clock: Element; left: number; wait: number } | undefined;
let scrolled = 0;
/** The most petals in the air; beyond it, the oldest fade early. */
const most = 140;

function cover() {
  if (!sheet) {
    sheet = Object.assign(document.createElement('div'), {
      className: 'petals',
      ariaHidden: 'true',
    });
    // Petals in the air fall on over the next page (src/pages.tsx).
    sheet.dataset.lasting = '';
    sheet.append(document.createElement('canvas'));
  }
  // An open dialog is above everything on the page: the petals join it there, on top.
  const beside = 'popover' in sheet && document.querySelector(':modal');
  if (beside) {
    sheet.popover = 'manual';
    if (!sheet.isConnected) document.body.append(sheet);
    if (sheet.matches(':popover-open')) sheet.hidePopover();
    sheet.showPopover();
  } else {
    sheet.removeAttribute('popover');
    if (!sheet.isConnected) document.body.append(sheet);
  }
}

const page: Layer = (dt, now) => {
  const over = sheet!;
  // A page swapped in meanwhile, or a dialog that took the sheet with it, leaves it behind.
  if (!over.isConnected || (over.popover && !over.matches(':popover-open'))) {
    over.removeAttribute('popover');
    if (!over.isConnected) document.body.append(over);
  }
  const canvas = over.firstElementChild as HTMLCanvasElement;
  const scale = density();
  const width = Math.round(window.innerWidth * scale);
  const height = Math.round(window.innerHeight * scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);

  // Petals follow the page a little as it scrolls. A jump to another place leaves them be, and
  // so does another page as it finds its own place under them.
  const by = window.scrollY - scrolled;
  scrolled = window.scrollY;
  const jumped = Math.abs(by) > window.innerHeight * 0.3 || performance.now() - drawnAt < 1000;
  const lift = jumped ? 0 : by * 0.35;
  const night = atNight();
  const palette = colours(night);
  const wind = breeze(now) * 0.55;

  if (striking && (striking.wait -= dt) <= 0) {
    stroke(striking.clock);
    striking.wait = apart;
    if (!--striking.left) striking = undefined;
  }
  for (const flower of flowers) {
    flower.age += dt;
    flower.y -= lift;
    const dye = palette[flower.tone % palette.length];
    // A ring of light runs out as it opens.
    const ring = flower.age / 0.7;
    if (ring < 1) {
      context.setTransform(scale, 0, 0, scale, flower.x * scale, flower.y * scale);
      context.globalAlpha = 0.5 * (1 - ring) ** 1.5;
      context.strokeStyle = night ? '#c9d8ff' : '#8cc2ec';
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(0, 0, 5 + flower.size * 2 * (1 - (1 - ring) ** 3), 0, Math.PI * 2);
      context.stroke();
    }
    loose.push(...letGo(flower, Math.random));
    const open = openness(flower.age);
    const turn = unwinding(flower.age);
    const lean = rising(open);
    const grown = 0.4 + 0.6 * open;
    for (const { petal, angle } of flower.petals) {
      const way = angle + turn;
      // Its base stays at the heart of the flower.
      const out = petal.size * grown * 0.5 * Math.cos(lean);
      petal.x = flower.x + Math.sin(way) * out;
      petal.y = flower.y - Math.cos(way) * out;
      petal.angle = way;
      petal.roll = 0;
      drawPetal(context, petal, dye, scale, Math.min(1, flower.age / 0.1), lean, grown);
    }
    const heart = Math.min(1, flower.age / opens) * (flower.petals.length / 5);
    if (heart > 0)
      drawStamens(
        context,
        flower.x,
        flower.y,
        flower.size * open,
        flower.turn + turn,
        dye,
        scale,
        heart,
      );
    for (const glint of flower.glints) {
      const part = (flower.age - glint.at) / 0.8;
      if (part <= 0 || part >= 1) continue;
      const swell = Math.sin(part * Math.PI);
      const colour = night ? '#f4f7ff' : palette[glint.tone % palette.length].hex;
      drawSparkle(
        context,
        flower.x + glint.x,
        flower.y + glint.y,
        glint.size * swell,
        colour,
        scale,
        swell * 0.9,
      );
    }
  }
  flowers = flowers.filter((flower) => flower.petals.length || flower.age < 1.4);

  for (const petal of loose) {
    drift(petal, dt, wind);
    draught(petal, pointer, dt);
    petal.y -= lift;
    const dye = palette[petal.tone % palette.length];
    drawPetal(context, petal, dye, scale, presence(petal), nod(petal));
  }
  loose = loose.filter(
    ({ x, y, size, age, life }) =>
      age < life && y < window.innerHeight + size && x > -size && x < window.innerWidth + size,
  );
  if (flowers.length || loose.length || striking) return true;
  // Nothing left in the air: the canvas and its memory go until the next click.
  over.remove();
  canvas.width = canvas.height = 0;
  return false;
};

/** Opens a blossom of a size at a place on the screen, with a few petals tossed up from it. */
export function openAt(x: number, y: number, { size = 19, tossed = 4 } = {}) {
  cover();
  const tone = Math.floor(Math.random() * 1000);
  const blossom = openBlossom(x, y, size, tone, Math.random);
  flowers.push({
    ...blossom,
    tone,
    turn: blossom.petals[0].angle,
    glints: Array.from({ length: 4 }, (_, index) => {
      const way = blossom.petals[0].angle + index * 1.7 + Math.random();
      const out = size * (1.35 + Math.random() * 0.9);
      return {
        x: Math.sin(way) * out,
        y: -Math.cos(way) * out,
        size: 2.6 + Math.random() * 3,
        at: 0.16 + index * 0.09,
        tone: Math.floor(Math.random() * 1000),
      };
    }),
  });
  loose.push(...tossPetals(x, y, tossed, size, tone, Math.random));
  // However fast the clicks, the air never fills up.
  for (const petal of loose.slice(0, Math.max(0, loose.length + flowers.length * 5 - most)))
    petal.life = Math.min(petal.life, petal.age + 0.6);
  scrolled = window.scrollY;
  wake(page);
}

/** Seconds from one stroke of the clock to the next. */
const apart = 0.62;

/** Strikes the hour on a clock on the page: with each stroke a ring of light runs out from it, and
 * one petal goes. */
export function strike(clock: Element, hour: number) {
  cover();
  striking = { clock, left: hour, wait: 0.3 };
  scrolled = window.scrollY;
  wake(page);
}
function stroke(clock: Element) {
  const { x, y, width, height } = clock.getBoundingClientRect();
  // The reader has gone on to another page.
  if (!width) return;
  const middle = { x: x + width / 2, y: y + height / 2, size: Math.max(12, width / 2.6) };
  const tone = Math.floor(Math.random() * 1000);
  // A blossom with no petals of its own is only its light.
  flowers.push({ ...middle, tone, turn: 0, age: 0, petals: [], glints: [] });
  const [petal] = tossPetals(middle.x, middle.y, 1, 26, tone, Math.random);
  petal.life += 1.5;
  loose.push(petal);
}

/* The skies at the top of the pages. */

/** Lets petals drift across `canvas`, behind the words over it, until the returned call. At
 * night a few stars come out there too. */
export function openSky(canvas: HTMLCanvasElement, count: number) {
  const context = canvas.getContext('2d')!;
  const stars = starsFor(settings.stars, Math.random);
  let flying: Petal[] = [];
  let width = 0;
  let height = 0;
  let seen = false;
  let shown = 0;
  let dark = atNight() ? 1 : 0;

  const layer: Layer = (dt, now) => {
    if (!seen || !width) return false;
    const scale = density();
    if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
    if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.width, canvas.height);
    shown = Math.min(1, shown + dt / 1.6);
    const night = atNight();
    const palette = colours(night);
    dark = Math.min(1, Math.max(0, dark + (night ? dt : -dt) / 1.6));
    if (dark)
      stars.forEach((star, index) => {
        const alpha = shown * dark * twinkle(star, now);
        const x = star.x * width;
        const y = star.y * height;
        // Every sixth is one of the site's own four-pointed ones.
        if (index % 6 === 0)
          return drawSparkle(context, x, y, 2 + star.size * 3, '#dbe8ff', scale, alpha * 0.85);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.globalAlpha = alpha * 0.8;
        context.fillStyle = '#e6eeff';
        context.beginPath();
        context.arc(x, y, star.size, 0, Math.PI * 2);
        context.fill();
      });
    const wind = breeze(now);
    // The pointer, seen from this sky; at rest it moves nothing.
    const stirred = Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20;
    const box = stirred ? canvas.getBoundingClientRect() : undefined;
    const here = box && { ...pointer, x: pointer.x - box.left, y: pointer.y - box.top };
    flying.forEach((petal, index) => {
      drift(petal, dt, wind);
      if (here) draught(petal, here, dt);
      const dye = palette[petal.tone % palette.length];
      const alpha = shown * presence(petal, 0.8) * Math.min(1, 0.5 + petal.depth * 0.5);
      drawPetal(context, petal, dye, scale, alpha, nod(petal));
      if (leftSky(petal, width, height)) flying[index] = bring(false);
    });
    return true;
  };
  const bring = (anywhere: boolean) => {
    const petal = skyPetal(width, height, Math.random, anywhere);
    petal.tone = Math.floor(Math.random() * 1000);
    return petal;
  };

  const measure = new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    const wanted = width ? skyCount(count, width) : 0;
    flying = flying.slice(0, wanted);
    while (flying.length < wanted) flying.push(bring(true));
    if (seen && wanted) wake(layer);
  });
  measure.observe(canvas);
  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) wake(layer);
  });
  watch.observe(canvas);
  return () => {
    seen = false;
    layers.delete(layer);
    measure.disconnect();
    watch.disconnect();
    canvas.width = canvas.height = 0;
  };
}
