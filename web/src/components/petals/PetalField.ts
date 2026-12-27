import { petals as settings } from '../../config/petals';
import { pointer, rest, wake, type Layer } from '../../sky/air';
import type { falling, Air } from '../../sky/falling';
import { seasonOf } from '../../sky/seasons';
import type { sights } from '../../sky/sights';
import { isUp, umbrellaOver } from '../../sky/umbrella';
import { weatherNow, type Spell } from '../../sky/weather';
import { drawCarried, looksOf } from './carried';
import {
  breeze,
  draught,
  drift,
  leftSky,
  nod,
  presence,
  skyCount,
  skyPetal,
  starsFor,
  twinkle,
  type Kind,
  type Petal,
} from './flight';
import { drawPetal, drawSparkle } from './paint';
import { atNight, colours, density } from './scatter';

/* The skies at the top of the pages. */

type Flying = Petal & { kind: Kind; leaves?: boolean };

/** What the wind carries in weather of one kind or another: that alone comes in greater numbers. */
const carriedIn: Partial<Record<Spell['kind'], Kind[]>> = {
  petals: ['petal'],
  leaves: ['maple', 'ginkgo'],
  seeds: ['seed'],
};
/** How many of a kind there are in this weather, beside the season's own. Rain and thick fog leave
 * few in the air, and crystals of snow come with the snow. */
function plenty(kind: Kind, { kind: weather, carries = 1, rain = 0, snow = 0, fog = 0 }: Spell) {
  if (kind === 'crystal') return snow && 0.4 + snow;
  if (snow) return 0;
  const more = weather === 'wind' || carriedIn[weather]?.includes(kind) ? carries : 1;
  return more * (1 - 0.65 * Math.max(rain, fog * 0.6));
}

/** Lets petals drift across `canvas`, and what else the season has, behind the words over it, until
 * the returned call. At night a few stars come out there too. */
export function openSky(canvas: HTMLCanvasElement, count: number) {
  const context = canvas.getContext('2d')!;
  const distant = canvas.parentElement?.querySelector<HTMLCanvasElement>('.distant-snow canvas');
  const stars = starsFor(settings.stars, Math.random);
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const carried = Object.entries(settings.seasons[seasonOf(new Date(), timeZone)]) as [
    Kind,
    number,
  ][];
  let flying: Flying[] = [];
  let weather: Spell | undefined;
  // What falls, and what else there is to see: their code is fetched for the first weather that
  // wants it.
  let falls: { fall: ReturnType<typeof falling>; sight: ReturnType<typeof sights> } | undefined;
  let umbrella: Air['umbrella'];
  let looked = 0;
  let force = weatherNow().wind ?? 1;
  let clear = 1;
  let width = 0;
  let height = 0;
  let pictureHeight: number | undefined;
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
    const spell = weatherNow();
    if (spell !== weather) change(spell);
    // The stars go behind the clouds, and the wind gets up or drops, over a few seconds.
    const slowly = 1 - Math.exp(-dt / 1.5);
    clear += (1 - Math.max(spell.clouds ?? 0, spell.fog ?? 0) - clear) * slowly;
    force += ((spell.wind ?? 1) - force) * slowly;
    const night = atNight();
    const palette = colours(night);
    dark = Math.min(1, Math.max(0, dark + (night ? dt : -dt) / 1.6));
    if (dark)
      stars.forEach((star, index) => {
        const alpha = shown * dark * clear * twinkle(star, now);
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
    const wind = breeze(now) * force;
    if (falls) {
      // The picture goes a little way with the page as that is scrolled.
      if (isUp() && now > looked + 0.2) [umbrella, looked] = [umbrellaOver(canvas), now];
      if (!isUp()) umbrella = undefined;
      const air = { paint: context, scale, width, height, pictureHeight, wind, night, umbrella };
      falls.sight.draw(air, spell, dt, now);
      falls.fall.draw(air, spell, dt, now);
    }
    // The pointer, seen from this sky; at rest it moves nothing.
    const stirred = Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20;
    const box = stirred ? canvas.getBoundingClientRect() : undefined;
    const here = box && { ...pointer, x: pointer.x - box.left, y: pointer.y - box.top };
    flying.forEach((petal, index) => {
      drift(petal, dt, wind);
      if (here) draught(petal, here, dt);
      const alpha = shown * presence(petal, 0.8) * Math.min(1, 0.5 + petal.depth * 0.5);
      if (petal.kind === 'petal') {
        const dye = palette[petal.tone % palette.length];
        drawPetal(context, petal, dye, scale, alpha, nod(petal));
      } else {
        const looks = looksOf(petal.kind, night);
        drawCarried(context, petal, looks[petal.tone % looks.length], scale, alpha, nod(petal));
      }
      if (leftSky(petal, width, height) && !petal.leaves) flying[index] = bring(petal.kind, false);
    });
    flying = flying.filter((petal) => !petal.leaves || !leftSky(petal, width, height));
    return true;
  };
  const bring = (kind: Kind, anywhere: boolean): Flying => ({
    ...skyPetal(width, height, Math.random, anywhere, kind),
    tone: Math.floor(Math.random() * 1000),
    kind,
  });

  /** Brings in what the weather has more of, from upwind, and lets go of what it has less of. */
  const stock = (anywhere: boolean) => {
    for (const [kind, share] of carried) {
      const wanted = width ? skyCount(count * share * plenty(kind, weatherNow()), width) : 0;
      const there = flying.filter((petal) => petal.kind === kind);
      there.forEach((petal, place) => (petal.leaves = place >= wanted));
      for (let more = there.length; more < wanted; more++) {
        const petal = bring(kind, anywhere);
        // Not all of them at once.
        if (!anywhere) petal.x -= Math.random() * width * 0.18;
        flying.push(petal);
      }
    }
  };
  function change(spell: Spell) {
    weather = spell;
    stock(false);
    if (falls || !(spell.rain || spell.snow || spell.sight)) return;
    Promise.all([import('../../sky/falling'), import('../../sky/sights')]).then(
      ([{ falling }, { sights }]) => (falls ??= { fall: falling(distant), sight: sights() }),
      // Offline the sky only has its clouds.
      () => {},
    );
  }

  const measure = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      if (target === distant) {
        pictureHeight = contentRect.height;
        continue;
      }
      ({ width, height } = contentRect);
      looked = 0;
      stock(true);
      if (seen && width) wake(layer);
    }
  });
  measure.observe(canvas);
  if (distant) measure.observe(distant);
  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) wake(layer);
  });
  watch.observe(canvas);
  return () => {
    seen = false;
    rest(layer);
    measure.disconnect();
    watch.disconnect();
    canvas.width = canvas.height = 0;
    if (distant) distant.width = distant.height = 0;
  };
}
