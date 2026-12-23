import { useSyncExternalStore } from 'react';
import { weathers, type Weather, type WeatherName } from '../config/weather';
import { skyTime } from './clock';
import { festivalOf } from './festivals';
import { drawWeather, isWeather, stays, suits, type Moment } from './forecast';
import { skyPeriod } from './hours';
import { seasonOf } from './seasons';

/**
 * The weather in the skies of the site, the same on every page of a visit: drawn from the library of
 * the season (config/weather.ts) when a visitor comes, and again whenever its while is over.
 */
export interface Spell extends Weather {
  id: WeatherName;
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
function begin(id: WeatherName, until = Date.now() + stays()): Spell {
  const spell = { id, until, ...weathers[id] };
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
    sessionStorage.setItem(key, JSON.stringify([id, until]));
  } catch {
    // Without storage every page begins with a weather of its own.
  }
  return spell;
}
function kept(): Spell | undefined {
  try {
    const [id, until] = JSON.parse(sessionStorage.getItem(key) ?? '[]') as unknown[];
    if (isWeather(id) && typeof until === 'number' && until > Date.now() && suits(id, moment()))
      return begin(id, until);
  } catch {
    // Nothing that can be read: a new one is drawn.
  }
}

let spell = isWeather(wished) ? begin(wished, Infinity) : (kept() ?? begin(drawWeather(moment())));
let timer = 0;
const followers = new Set<() => void>();
const themes = new MutationObserver(() => look());

/** Lets another weather come, as it does by itself after a while. */
export function changeWeather() {
  spell = begin(drawWeather(moment(), spell.id));
  look();
  for (const follower of followers) follower();
}
/** Waits for the end of the spell. What only the day or the night has goes with it. */
function look() {
  window.clearTimeout(timer);
  if (document.hidden || spell.until === Infinity) return;
  if (Date.now() >= spell.until || !suits(spell.id, moment())) return changeWeather();
  timer = window.setTimeout(look, Math.min(60_000, spell.until - Date.now() + 10));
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
