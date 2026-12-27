import { petals as settings } from '../../config/petals';
import { pointer, rest, wake, type Layer } from '../../sky/air';
import type { falling, Air } from '../../sky/falling';
import { asPainted } from '../../sky/framed';
import { seasonOf } from '../../sky/seasons';
import type { sights } from '../../sky/sights';
import { isUp, umbrellaOver } from '../../sky/umbrella';
import { followWeather, weatherNow, type Spell } from '../../sky/weather';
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
import { dotOf, drawPetal, sparkleOf } from './paint';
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
  const picture = canvas.parentElement?.querySelector<HTMLImageElement>('.painting img');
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
  let painted: ReturnType<typeof asPainted> | undefined;
  let umbrellaDirty = true;
  let wasUp = false;
  let force = weatherNow().wind ?? 1;
  let clear = 1;
  let width = 0;
  let height = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pictureHeight: number | undefined;
  let seen = false;
  let shown = 0;
  let dark = atNight() ? 1 : 0;
  const starDot = dotOf('#e6eeff');
  const starSparkle = sparkleOf('#dbe8ff');

  const layer: Layer = (dt, now) => {
    if (!seen || !width) return false;
    const scale = density();
    const wantW = Math.round(width * scale);
    const wantH = Math.round(height * scale);
    if (canvasWidth !== wantW || canvasHeight !== wantH) {
      canvas.width = canvasWidth = wantW;
      canvas.height = canvasHeight = wantH;
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvasWidth, canvasHeight);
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
    if (dark > 0 && clear > 0.002) {
      const base = shown * dark * clear;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      for (let index = 0; index < stars.length; index++) {
        const star = stars[index]!;
        const alpha = base * twinkle(star, now);
        if (alpha <= 0.004) continue;
        const x = star.x * width;
        const y = star.y * height;
        // Every sixth is one of the site's own four-pointed ones.
        if (index % 6 === 0) {
          const span = (2 + star.size * 3) * (16 / 14);
          context.globalAlpha = alpha * 0.85;
          context.drawImage(starSparkle, x - span, y - span, span * 2, span * 2);
        } else {
          const span = star.size * 2;
          context.globalAlpha = alpha * 0.8;
          context.drawImage(starDot, x - span, y - span, span * 2, span * 2);
        }
      }
    }
    const wind = breeze(now) * force;
    let activeFalls = false;
    if (falls) {
      const up = isUp();
      // The picture goes a little way with the page as that is scrolled; only remeasure on scroll
      // or resize instead of reading layout on a timer at rest.
      if (up && (!wasUp || umbrellaDirty)) {
        painted ??= picture ? asPainted(picture) : undefined;
        umbrella = umbrellaOver(canvas, picture, painted);
        umbrellaDirty = false;
      } else if (!up) {
        umbrella = undefined;
      }
      wasUp = up;
      const air = { paint: context, scale, width, height, pictureHeight, wind, night, umbrella };
      const sightActive = falls.sight.draw(air, spell, dt, now);
      const fallActive = falls.fall.draw(air, spell, dt, now);
      activeFalls = sightActive || fallActive;
    }
    // The pointer, seen from this sky; at rest it moves nothing.
    const stirred = Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20;
    const box = stirred ? canvas.getBoundingClientRect() : undefined;
    const here = box && { ...pointer, x: pointer.x - box.left, y: pointer.y - box.top };
    let write = 0;
    for (let index = 0; index < flying.length; index++) {
      const petal = flying[index]!;
      drift(petal, dt, wind);
      if (here) draught(petal, here, dt);
      const pad = petal.size * 1.5;
      if (
        petal.x + pad >= 0 &&
        petal.x - pad <= width &&
        petal.y + pad >= 0 &&
        petal.y - pad <= height
      ) {
        const alpha = shown * presence(petal, 0.8) * Math.min(1, 0.5 + petal.depth * 0.5);
        if (petal.kind === 'petal') {
          const dye = palette[petal.tone % palette.length]!;
          drawPetal(context, petal, dye, scale, alpha, nod(petal));
        } else {
          const looks = looksOf(petal.kind, night);
          drawCarried(context, petal, looks[petal.tone % looks.length]!, scale, alpha, nod(petal));
        }
      }
      if (leftSky(petal, width, height)) {
        if (petal.leaves) continue;
        flying[write++] = bring(petal.kind, false);
      } else {
        flying[write++] = petal;
      }
    }
    flying.length = write;
    // Stop when nothing is in the air, as on the 404 page by day.
    if (
      !flying.length &&
      !dark &&
      !night &&
      !activeFalls &&
      !(spell.rain || spell.snow || spell.sight)
    )
      return false;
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
      ([{ falling }, { sights }]) => {
        falls ??= { fall: falling(distant), sight: sights() };
        if (seen && width) wake(layer);
      },
      // Offline the sky only has its clouds.
      () => {},
    );
  }

  const nudge = () => {
    if (seen && width) wake(layer);
  };
  const onScroll = () => {
    if (wasUp) umbrellaDirty = true;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const stopWeather = followWeather(nudge);
  const themes = new MutationObserver(nudge);
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const measure = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      if (target === distant) {
        pictureHeight = contentRect.height;
        continue;
      }
      ({ width, height } = contentRect);
      painted = undefined;
      umbrellaDirty = true;
      stock(true);
      if (seen && width) wake(layer);
    }
  });
  measure.observe(canvas);
  if (distant) measure.observe(distant);
  const watch = new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1]!.isIntersecting;
    if (seen && width) wake(layer);
    else if (!seen) rest(layer);
  });
  watch.observe(canvas);
  return () => {
    seen = false;
    rest(layer);
    window.removeEventListener('scroll', onScroll);
    stopWeather();
    themes.disconnect();
    measure.disconnect();
    watch.disconnect();
    canvas.width = canvas.height = 0;
    if (distant) distant.width = distant.height = 0;
  };
}
