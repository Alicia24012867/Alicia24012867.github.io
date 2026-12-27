import { afterLoad } from '../../src/afterLoad';
import { sky } from '../../src/config/sky';
import { watchHours } from '../../src/sky/clock';
import { followWeather, weatherNow } from '../../src/sky/weather';
import { paintMoons } from './moon';

/**
 * Runs it once the page has been drawn. A canvas that asks for the graphics chip while that is still
 * busy with the first picture holds the page up for some 90 ms, and for 5 ms a moment later.
 */
function onceDrawn(run: () => void) {
  let idle = 0;
  const timer = window.setTimeout(() => {
    if (typeof requestIdleCallback === 'function')
      idle = requestIdleCallback(run, { timeout: 1000 });
    else run();
  }, 400);
  return () => {
    window.clearTimeout(timer);
    if (idle) cancelIdleCallback(idle);
  };
}

/**
 * Starts the live layers of a painted sky (homepage and 404): hour light, weather umbrella,
 * lunar phase, WebGL breeze, and the petal/weather canvas. Returns one cleanup for page swaps.
 */
export function mountPaintedSky(section: HTMLElement) {
  const stops: (() => void)[] = [];
  stops.push(watchHours(document));

  const umbrellaHost = section.querySelector<HTMLElement>('.umbrella');
  const syncUmbrella = () => {
    if (!umbrellaHost) return;
    const want = !!weatherNow().umbrella;
    const has = umbrellaHost.querySelector(':scope > i');
    if (want && !has) umbrellaHost.append(document.createElement('i'));
    else if (!want && has) has.remove();
  };
  stops.push(followWeather(syncUmbrella));
  syncUmbrella();

  stops.push(paintMoons(section));

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const picture = section.querySelector<HTMLImageElement>('.painting img');
  const petalCanvas = section.querySelector<HTMLCanvasElement>('.petal-sky');
  const petalCount = Number(petalCanvas?.dataset.petalSky ?? 0);

  let stopBreeze: (() => void) | undefined;
  let stopPetals: (() => void) | undefined;

  const syncMotion = () => {
    stopBreeze?.();
    stopBreeze = undefined;
    stopPetals?.();
    stopPetals = undefined;
    if (calm.matches) return;
    if (sky.wind && picture) {
      stopBreeze = afterLoad(
        () => import('../../src/sky/wind'),
        ({ blow }) => {
          let gone = false;
          let stop: (() => void) | undefined;
          const cancel = onceDrawn(() => {
            if (gone) return;
            void blow(picture).then((end) => {
              if (gone) end?.();
              else stop = end;
            });
          });
          return () => {
            gone = true;
            cancel();
            stop?.();
          };
        },
      );
    }
    if (petalCanvas) {
      stopPetals = afterLoad(
        () => import('../../src/components/petals/PetalField'),
        ({ openSky }) => openSky(petalCanvas, petalCount),
      );
    }
  };
  syncMotion();
  calm.addEventListener('change', syncMotion);
  stops.push(() => {
    calm.removeEventListener('change', syncMotion);
    stopBreeze?.();
    stopPetals?.();
  });

  return () => {
    for (const stop of stops) stop();
  };
}
