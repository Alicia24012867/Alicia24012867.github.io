import type { Umbrella } from './falling';
import { asPainted } from './framed';
import { weatherNow } from './weather';

/**
 * The umbrella that the girl in the picture of the sky puts up in rain and snow. It is painted by
 * scripts/umbrella.py, which prints these places: they are told in the picture's own pixels.
 */
export const box = { x: 1216, y: -128, width: 816, height: 720 };
export const middle = { x: 1656, y: 149 };
/** The way from the shaft's hand to the middle of the cloth, and what lies across it. */
export const lean = { x: 0.454, y: -0.891 };
/** The tips of the ribs along the upper edge, from her side to the other, and those below. */
const over = [
  [1248, 257],
  [1257, 34],
  [1482, -76],
  [1799, 20],
  [1987, 260],
] as const;
const under = [
  [1248, 257],
  [1702, 552],
  [1934, 478],
  [1987, 260],
] as const;

let held: number | undefined;
/** How far it is open. It is as soon as the weather is there, but where the wind blows she opens and
 * folds it (canopy.ts). */
const open = () => held ?? +!!weatherNow().umbrella;
/** Whether it keeps the rain off. */
export const isUp = () => open() > 0.5;
/** For the styles, which let the cloth reflect light onto her hair (painted.css). */
export const tellStyles = () =>
  void document.documentElement.toggleAttribute('data-umbrella', open() > 0.97);
/** Has it as far open as this, or lets the weather say so again. */
export function hold(far?: number) {
  held = far;
  tellStyles();
}

/** The umbrella as it stands over a canvas that lies on the picture, for what falls on it. */
export function umbrellaOver(canvas: HTMLElement): Umbrella | undefined {
  const picture = canvas.parentElement?.querySelector<HTMLImageElement>('.painting img');
  if (!picture) return;
  const { scale, left, top } = asPainted(picture);
  // The picture begins below the top of its sky, and sinks a little as the page is scrolled.
  const down = picture.getBoundingClientRect().top - canvas.getBoundingClientRect().top;
  const place = ([x, y]: readonly [number, number]) => ({
    x: (x - left) * scale,
    y: (y - top) * scale + down,
  });
  const edge = over.map(place);
  const [first, last] = [edge[0]!, edge[edge.length - 1]!];
  const topAt = (x: number) => {
    const next = edge.findIndex((tip) => tip.x > x);
    if (next < 1) return;
    const [a, b] = [edge[next - 1]!, edge[next]!];
    const part = (x - a.x) / (b.x - a.x);
    // The hem draws in between two tips.
    return a.y + (b.y - a.y) * part + 32 * scale * 4 * part * (1 - part);
  };
  return {
    topAt,
    covers(x, y, slant) {
      const cloth = topAt(x);
      if (cloth !== undefined && y > cloth) return true;
      return (
        y > first.y && x > first.x + (y - first.y) * slant && x < last.x + (y - last.y) * slant
      );
    },
    tips: under.map(place),
  };
}
