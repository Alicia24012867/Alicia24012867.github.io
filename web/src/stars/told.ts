import { showers } from '../config/showers.ts';
import { moments, tales, wanderers } from '../config/stars.ts';
import { moonName, moonPhase } from '../sky/hours.ts';
import { homes, named } from './catalogue.ts';
import {
  heightOf,
  moonPlace,
  planetPlace,
  seenFrom,
  sunPlace,
  type Place,
  type Planet,
  type Vector,
} from './heavens.ts';
import { radiantOf } from './meteors.ts';

/** What can be asked about in the sky. */
export type Thing =
  | { kind: 'star'; star: number }
  | { kind: 'planet'; planet: Planet }
  | { kind: 'shower'; shower: number }
  | { kind: 'moon' }
  | { kind: 'sun' };

/** What is said of it, a line at a time. */
export interface Told {
  name: string;
  chinese?: string | undefined;
  /** Where it belongs and how far away it is. */
  facts: string;
  /** When the light that is seen now set out. */
  light?: string;
  tale?: string | undefined;
}

const nameOf = new Map(named.map(([star, name, years]) => [star, { name, years }]));

const yearsOf = (date: Date) => date.getFullYear() + date.getMonth() / 12;
const count = new Intl.NumberFormat('en');
const monthDay = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric' });
/** A year as it is spoken of: “in 1990”, “around 1163”, “around 190 BC”. */
function spoken(year: number, years: number) {
  const step = years > 1000 ? 10 : 1;
  const whole = Math.round(year / step) * step;
  return `${years > 60 ? 'around' : 'in'} ${whole > 0 ? whole : `${1 - whole} BC`}`;
}
/** What was going on when light set out that has been on its way for so many years. */
function momentOf(year: number, years: number) {
  const near = moments.reduce((a, b) => (Math.abs(b[0] - year) < Math.abs(a[0] - year) ? b : a));
  return Math.abs(near[0] - year) <= Math.max(1, years * 0.02) ? near : undefined;
}
function setOut(years: number, date: Date) {
  const year = yearsOf(date) - years;
  const moment = momentOf(year, years);
  // Its distance is not known to the year, so the moment may have the word.
  const when = spoken(moment?.[0] ?? year, moment && years <= 1000 ? Math.max(years, 61) : years);
  return `The light you see set out ${moment ? `${when}, ${moment[1]}` : when}.`;
}

/** All that there is to tell about something in the sky. */
export function tellOf(thing: Thing, date: Date): Told {
  if (thing.kind === 'star') {
    const { name, years } = nameOf.get(thing.star)!;
    const [chinese, tale] = tales[name] ?? [];
    return {
      name,
      chinese,
      facts: `in ${homes[thing.star]} · ${count.format(years)} light-years away`,
      light: setOut(years, date),
      tale,
    };
  }
  if (thing.kind === 'planet') {
    const [chinese, tale] = wanderers[thing.planet];
    const { away } = planetPlace(thing.planet, date);
    // Light takes 499 seconds from the sun to the earth.
    return {
      name: thing.planet,
      chinese,
      facts: `${Math.round((away * 499) / 60)} light-minutes away`,
      tale,
    };
  }
  if (thing.kind === 'shower') {
    const { name, chinese, night, hourly, tale } = showers[thing.shower]!;
    const [month, on] = night.split('-').map(Number) as [number, number];
    return {
      name: `The ${name}`,
      chinese,
      facts: `up to ${hourly} shooting stars an hour`,
      light: `Most of them fall in the night after ${monthDay.format(new Date(2027, month - 1, on))}. On this page they are less patient.`,
      tale,
    };
  }
  const [chinese, tale] = wanderers[thing.kind];
  return thing.kind === 'moon'
    ? { name: 'The moon', chinese, facts: moonName(moonPhase(date)), tale }
    : { name: 'The sun', chinese, facts: 'a star among the others', tale };
}

/** The place in the heavens of something, at a time. */
export function placeOf(thing: Thing, date: Date, stars: readonly { at: Vector }[]): Vector {
  if (thing.kind === 'star') return stars[thing.star]!.at;
  if (thing.kind === 'planet') return planetPlace(thing.planet, date).at;
  if (thing.kind === 'shower') return radiantOf(thing.shower);
  return thing.kind === 'moon' ? moonPlace(date) : sunPlace(date);
}

/** How high something stands over a place at a time, in degrees. */
export const heightAt = (at: Vector, date: Date, over: Place) => heightOf(seenFrom(over, date, at));
