import { lasts, seasons, weathers, type WeatherName } from '../config/weather.ts';
import type { Season } from './seasons.ts';

/** What the next weather has to fit in with. */
export interface Moment {
  season: Season;
  dark: boolean;
  /** Whether fireworks or lanterns are in the sky tonight, which want it clear. */
  festive: boolean;
}

export const isWeather = (name: unknown): name is WeatherName =>
  typeof name === 'string' && Object.hasOwn(weathers, name);

/** Whether a weather can be at a moment. */
export function suits(name: WeatherName, { dark, festive }: Moment) {
  const { only, clouds = 0, rain, fog } = weathers[name];
  if (only && (only === 'night') !== dark) return false;
  return !festive || (clouds <= 0.3 && !rain && !fog);
}

/**
 * What may come at a moment, and how often it does beside the others. One weather leads to another:
 * a rain grows heavier or eases by one degree more often than not, and rainbows come after rain.
 */
export function chances(moment: Moment, last?: WeatherName): [WeatherName, number][] {
  const before = last && weathers[last];
  return (Object.entries(seasons[moment.season]) as [WeatherName, number][])
    .filter(([name]) => name !== last && suits(name, moment))
    .map(([name, often]) => {
      const { kind, degree, sight, rain } = weathers[name];
      if (sight === 'rainbow' && !rain) return [name, often * (before?.rain ? 6 : 0.5)];
      const near = degree && before?.degree && Math.abs(degree - before.degree) === 1;
      return [name, before?.kind === kind && near ? often * 2 : often];
    });
}

/** Draws the next weather from the library of the season. */
export function drawWeather(moment: Moment, last?: WeatherName, random = Math.random): WeatherName {
  const all = chances(moment, last);
  let left = random() * all.reduce((sum, [, often]) => sum + often, 0);
  return (all.find(([, often]) => (left -= often) < 0) ?? all[0]!)[0];
}

/** For how long it stays, in milliseconds. */
export const stays = (random = Math.random) =>
  (lasts.least + random() * (lasts.most - lasts.least)) * 60_000;
