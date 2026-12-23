import { rest, wake } from './air';
import type { Festival } from './festivals';
import { fireworks } from './fireworks';
import { lanterns } from './lanterns';

/** The sky that a festive night is painted into: a canvas over it, in CSS pixels. */
export interface FestiveSky {
  paint: CanvasRenderingContext2D;
  /** Over the sea at the end of a page, or on the homepage behind the words. */
  overSea: boolean;
  width: number;
  height: number;
  small: boolean;
  /** Where the sky ends, over the water. On the homepage it goes on behind the clouds. */
  horizon: number;
  night: boolean;
}
/** What fills it: drawn each frame, and sent up from where the reader presses. */
export interface Feast {
  draw(dt: number, time: number): void;
  send(x: number, y: number): void;
}
const feasts: Record<Festival, (sky: FestiveSky) => Feast> = { fireworks, lanterns };

/** Fills the sky of a festive night, while it is in sight. */
export function celebrate(canvas: HTMLCanvasElement, kind: Festival, place: 'home' | 'sea') {
  const root = document.documentElement;
  const dots = Math.min(2, window.devicePixelRatio || 1);
  const sky: FestiveSky = {
    paint: canvas.getContext('2d')!,
    overSea: place === 'sea',
    width: 0,
    height: 0,
    small: false,
    horizon: 0,
    night: true,
  };
  const feast = feasts[kind](sky);
  let time = 0;
  const draw = (dt: number) => {
    time += dt;
    const { paint, width, height } = sky;
    if (!width) return true;
    sky.night = root.dataset.theme === 'night';
    paint.setTransform(dots, 0, 0, dots, 0, 0);
    paint.globalAlpha = 1;
    paint.clearRect(0, 0, width, height);
    feast.draw(dt, time);
    return true;
  };

  const sizes = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    canvas.width = Math.round(width * dots);
    canvas.height = Math.round(height * dots);
    const horizon = sky.overSea ? (297 / 582) * height : height;
    Object.assign(sky, { width, height, horizon, small: width < 800 });
  });
  sizes.observe(canvas);
  const sight = new IntersectionObserver((entries) => {
    if (entries[entries.length - 1]!.isIntersecting) wake(draw);
    else rest(draw);
  });
  sight.observe(canvas);
  // A press on the open sky sends one up to that very place.
  const field = canvas.parentElement!;
  const onClick = ({ target, clientX, clientY }: MouseEvent) => {
    if (!(target instanceof Element) || target.closest('a, button, .water, .sky-note')) return;
    const { left, top } = canvas.getBoundingClientRect();
    if (clientY - top < sky.horizon) feast.send(clientX - left, clientY - top);
  };
  field.addEventListener('click', onClick);
  return () => {
    sizes.disconnect();
    sight.disconnect();
    field.removeEventListener('click', onClick);
    rest(draw);
  };
}
