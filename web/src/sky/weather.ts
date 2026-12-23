import { useSyncExternalStore } from 'react';
import { weathers, type Weather, type WeatherName } from '../config/weather';
import { skyTime } from './clock';
import { festivalOf } from './festivals';
import { drawWeather, isWeather, stays, suits, type Moment } from './forecast';
import { skyPeriod } from './hours';
import { seasonOf } from './seasons';
import { dry, restoreTraces, tracesAt, type Traces } from './traces';

/**
 * The weather in the skies of the site, the same on every page of a visit: drawn from the library of
 * the season (config/weather.ts) when a visitor comes, and again whenever its while is over.
 */
export interface Spell extends Weather {
  id: WeatherName;
  traces: Traces;
  /** When it goes over into another. */
  until: number;
}

const root = document.documentElement;
const key = 'alicia-weather';
const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
/** The one that the address asks for, which stays. */
const wished = new URLSearchParams(location.search).get('weather');

function moment(): Moment {
  const { now } = skyTime();
  return {
    season: seasonOf(now, timeZone),
    dark: root.dataset.theme === 'night' || skyPeriod(now) === 'night',
    festive: !!festivalOf(now),
  };
}
function begin(id: WeatherName, traces: Traces, until = Date.now() + stays()): Spell {
  const spell = { id, until, traces, ...weathers[id] };
  // For the styles (weather.css), which have three degrees of clouds and of fog.
  const degree = (part = 0) => (part < 0.1 ? '' : part < 0.4 ? '1' : part < 0.7 ? '2' : '3');
  const say = (name: string, value = '') => {
    if (value) root.dataset[name] = value;
    else delete root.dataset[name];
  };
  say('weather', id);
  say('clouds', degree(spell.clouds));
  say('fog', degree(spell.fog));
  say('sight', spell.sight);
  try {
    sessionStorage.setItem(key, JSON.stringify([id, until, traces]));
  } catch {
    // Without storage every page begins with a weather of its own.
  }
  return spell;
}
function initial(): Spell {
  const now = Date.now();
  let traces = dry(now);
  try {
    const [id, until, saved] = JSON.parse(sessionStorage.getItem(key) ?? '[]') as unknown[];
    if (isWeather(id) && (typeof until === 'number' || until === null)) {
      // A preview URL holds its weather indefinitely (Infinity is stored as null).
      traces = restoreTraces(saved, weathers[id], until ?? now, now);
      if (!isWeather(wished) && until && until > now && suits(id, moment()))
        return begin(id, traces, until);
    }
  } catch {
    // Older visits and storage-free browsers can start dry.
  }
  return isWeather(wished) ? begin(wished, traces, Infinity) : begin(drawWeather(moment()), traces);
}

let spell = initial();
export const tracesNow = () => tracesAt(spell.traces, spell, Date.now());

/** Only repaint while something is accumulating or drying. */
function showTraces() {
  const { glass, water, pools, snow, at } = tracesNow();
  root.toggleAttribute('data-wet', water > 0);
  root.toggleAttribute('data-misted', glass > 0.05 || !!(spell.fog || spell.rain || spell.snow));
  root.style.setProperty('--snow-depth', String(snow));
  root.style.setProperty('--pool-depth', String(pools));
  const sunny = !spell.rain && !spell.snow && !spell.fog && (spell.clouds ?? 0) < 0.4;
  root.toggleAttribute('data-dew', sunny && !!(water || glass));
  root.style.setProperty('--dew', String(sunny ? Math.min(1, water * 2 + glass) : 0));
  const next = tracesAt(spell.traces, spell, at + 1000);
  return glass !== next.glass || water !== next.water || snow !== next.snow || pools !== next.pools;
}
let timer = 0;
const followers = new Set<() => void>();
const themes = new MutationObserver(() => look());

/** Lets another weather come, as it does by itself after a while. */
export function changeWeather() {
  const traces = restoreTraces(spell.traces, spell, spell.until, Date.now());
  spell = begin(drawWeather(moment(), spell.id), traces);
  look();
  for (const follower of followers) follower();
}
/** Waits for the end of the spell. What only the day or the night has goes with it. */
function look() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  if (spell.until !== Infinity && (Date.now() >= spell.until || !suits(spell.id, moment())))
    return changeWeather();
  const changing = showTraces();
  if (changing || spell.until !== Infinity)
    timer = window.setTimeout(
      look,
      Math.min(changing ? 1000 : 60_000, spell.until - Date.now() + 10),
    );
}

function follow(follower: () => void) {
  followers.add(follower);
  if (followers.size === 1) {
    look();
    document.addEventListener('visibilitychange', look);
    themes.observe(root, { attributeFilter: ['data-theme'] });
  }
  return () => {
    followers.delete(follower);
    if (followers.size) return;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', look);
    themes.disconnect();
  };
}

export const weatherNow = () => spell;
export const useWeather = () => useSyncExternalStore(follow, weatherNow);
