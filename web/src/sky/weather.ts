import { weathers, type Weather, type WeatherName } from '../config/weather';
import { skyTime } from './clock';
import { festivalOf } from './festivals';
import { drawWeather, isWeather, stays, suits, type Moment } from './forecast';
import { skyPeriod } from './hours';
import { seasonOf } from './seasons';
import { bare, restoreSnow, snowAt, type Snow } from './snow';

/**
 * The weather in the skies of the site, the same on every page of a visit: drawn from the library of
 * the season (config/weather.ts) when a visitor comes, and again whenever its while is over.
 */
export interface Spell extends Weather {
  id: WeatherName;
  /** What lay on the umbrella as it began. */
  lay: Snow;
  /** When it goes over into another. */
  until: number;
}

const root = document.documentElement;
const key = 'alicia-weather';
const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
/** The one that the address asks for, which stays. */
const wished = () => new URLSearchParams(location.search).get('weather');

function applyDataset(spell: Spell) {
  // For the styles (weather.css), which have three degrees of clouds and of fog.
  const degree = (part = 0) => (part < 0.1 ? '' : part < 0.4 ? '1' : part < 0.7 ? '2' : '3');
  const say = (name: string, value = '') => {
    if (value) root.dataset[name] = value;
    else delete root.dataset[name];
  };
  say('weather', spell.id);
  say('clouds', degree(spell.clouds));
  say('fog', degree(spell.fog));
  say('sight', spell.sight);
}

function moment(): Moment {
  const { now } = skyTime();
  return {
    season: seasonOf(now, timeZone),
    dark: root.dataset.theme === 'night' || skyPeriod(now) === 'night',
    festive: !!festivalOf(now),
  };
}
function begin(id: WeatherName, lay: Snow, until = Date.now() + stays()): Spell {
  const spell = { id, until, lay, ...weathers[id] };
  applyDataset(spell);
  try {
    sessionStorage.setItem(key, JSON.stringify([id, until, lay]));
  } catch {
    // Without storage every page begins with a weather of its own.
  }
  return spell;
}
function initial(): Spell {
  const now = Date.now();
  const ask = wished();
  let lay = bare(now);
  try {
    const [id, until, saved] = JSON.parse(sessionStorage.getItem(key) ?? '[]') as unknown[];
    if (isWeather(id) && (typeof until === 'number' || until === null)) {
      // A preview URL holds its weather indefinitely (Infinity is stored as null).
      lay = restoreSnow(saved, weathers[id], until ?? now, now);
      if (!isWeather(ask) && until && until > now && suits(id, moment()))
        return begin(id, lay, until);
    }
  } catch {
    // Without storage it begins with none.
  }
  return isWeather(ask) ? begin(ask, lay, Infinity) : begin(drawWeather(moment()), lay);
}

let spell = initial();
/** How deep the snow lies on the umbrella now. */
export const snowNow = () => snowAt(spell.lay, spell, Date.now()).depth;

/** Shows it, and says whether there will be more or less of it in a moment. */
function showSnow() {
  const depth = snowNow();
  root.style.setProperty('--snow-depth', String(depth));
  return depth !== snowAt(spell.lay, spell, Date.now() + 1000).depth;
}
let timer = 0;
const followers = new Set<() => void>();
const themes = new MutationObserver(() => look());

/** Lets another weather come, as it does by itself after a while. */
export function changeWeather() {
  const lay = restoreSnow(spell.lay, spell, spell.until, Date.now());
  spell = begin(drawWeather(moment(), spell.id), lay);
  look();
  for (const follower of followers) follower();
}
/** Waits for the end of the spell. What only the day or the night has goes with it. */
function look() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  if (spell.until !== Infinity && (Date.now() >= spell.until || !suits(spell.id, moment())))
    return changeWeather();
  const changing = showSnow();
  if (changing || spell.until !== Infinity)
    timer = window.setTimeout(
      look,
      Math.min(changing ? 1000 : 60_000, spell.until - Date.now() + 10),
    );
}

/** Re-applies the active weather to the root after a page swap, honouring `?weather=`. */
export function syncWeather() {
  const ask = wished();
  if (isWeather(ask)) {
    if (spell.id !== ask || spell.until !== Infinity)
      spell = begin(ask, restoreSnow(spell.lay, spell, spell.until, Date.now()), Infinity);
    else applyDataset(spell);
  } else {
    if (spell.until === Infinity) spell = initial();
    else applyDataset(spell);
  }
}

export function followWeather(follower: () => void) {
  followers.add(follower);
  if (followers.size === 1) {
    syncWeather();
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
