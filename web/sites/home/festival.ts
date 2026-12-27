import { afterLoad } from '../../src/afterLoad';
import { follow, skyTime } from '../../src/sky/clock';
import { festivalOf, wished, type Festival } from '../../src/sky/festivals';

const kinds: readonly string[] = ['fireworks', 'lanterns'] satisfies Festival[];

/** What stands in the sky on a festive night (config/festivals.ts); on any other, nothing does. */
export function mountFestival(hero: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let active: Festival | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let stop: (() => void) | undefined;

  const pick = (): Festival | undefined => {
    if (calm.matches) return undefined;
    const wish = wished();
    return wish && kinds.includes(wish) ? (wish as Festival) : festivalOf(skyTime().now);
  };

  const sync = () => {
    const next = pick();
    if (next === active) return;
    stop?.();
    stop = undefined;
    canvas?.remove();
    canvas = undefined;
    active = next;
    if (!next) return;
    canvas = document.createElement('canvas');
    canvas.className = 'festive';
    canvas.setAttribute('aria-hidden', 'true');
    const before = hero.querySelector('.shooting-sky');
    if (before) before.before(canvas);
    else hero.append(canvas);
    const target = canvas;
    stop = afterLoad(
      () => import('../../src/sky/festive'),
      ({ celebrate }) => celebrate(target, next),
    );
  };

  sync();
  const stopClock = follow(sync);
  calm.addEventListener('change', sync);

  return () => {
    stopClock();
    calm.removeEventListener('change', sync);
    stop?.();
    canvas?.remove();
  };
}
