import { petals as settings } from '../../config/petals';
import { drawnAt } from '../../navigation';
import { pointer, wake, type Layer } from '../../sky/air';
import { breeze, draught, drift, nod, presence, scatterPetals, type Petal } from './flight';
import { drawPetal, dyeOf, type Dye } from './paint';
import './petals.css';

export const atNight = () => document.documentElement.dataset.theme === 'night';
/** The colours of the theme and the time of day (sky/clock.ts), ready to paint with. */
const palettes: Partial<Record<'day' | 'evening' | 'night', Dye[]>> = {};
export function colours(night: boolean) {
  const evening = document.documentElement.dataset.sky === 'evening';
  const time = night ? 'night' : evening ? 'evening' : 'day';
  return (palettes[time] ??= settings[time].map((hex) => dyeOf(hex, night)));
}
/** Canvas pixels to a CSS pixel; more than two are not worth drawing. */
export const density = () => Math.min(2, window.devicePixelRatio || 1);

/* Those the reader lets go, over the whole page. */

let sheet: HTMLElement | undefined;
let loose: Petal[] = [];
/** A clock that strikes: the strokes it has left, and the seconds to the next. */
let striking: { clock: Element; left: number; wait: number } | undefined;
let scrolled = 0;
/** The most petals in the air; beyond it, the oldest fade early. */
const most = 140;

function cover() {
  sheet ??= document.querySelector<HTMLElement>('.petals') ?? undefined;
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
  const palette = colours(atNight());
  const wind = breeze(now) * 0.55;

  if (striking && (striking.wait -= dt) <= 0) {
    stroke(striking.clock);
    striking.wait = apart;
    if (!--striking.left) striking = undefined;
  }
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
  if (loose.length || striking) return true;
  // Nothing left in the air: the canvas and its memory go until the next click.
  if (over.hasAttribute('data-astro-transition-persist')) over.removeAttribute('popover');
  else over.remove();
  canvas.width = canvas.height = 0;
  return false;
};

/** Lets a handful of petals go at a place on the screen. */
export function scatter(x: number, y: number, { size = 18, count = 7 } = {}) {
  cover();
  const tone = Math.floor(Math.random() * 1000);
  loose.push(...scatterPetals(x, y, count, size, tone, Math.random));
  // However fast the clicks, the air never fills up.
  for (const petal of loose.slice(0, Math.max(0, loose.length - most)))
    petal.life = Math.min(petal.life, petal.age + 0.6);
  scrolled = window.scrollY;
  wake(page, true);
}

/** Seconds from one stroke of the clock to the next. */
const apart = 0.62;

/** Strikes the hour on a clock on the page: with each stroke it lets one petal go. */
export function strike(clock: Element, hour: number) {
  cover();
  striking = { clock, left: hour, wait: 0.3 };
  scrolled = window.scrollY;
  wake(page, true);
}
function stroke(clock: Element) {
  const { x, y, width, height } = clock.getBoundingClientRect();
  // The reader has gone on to another page.
  if (!width) return;
  const tone = Math.floor(Math.random() * 1000);
  loose.push(...scatterPetals(x + width / 2, y + height / 2, 1, 16, tone, Math.random));
}
