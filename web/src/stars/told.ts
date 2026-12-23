import { showers } from '../config/showers.ts';
import { moments, tales, wanderers } from '../config/stars.ts';
import { moonName, moonPhase } from '../sky/hours.ts';
import { byAge, homes, named } from './catalogue.ts';
import {
  bearingOf,
  heightOf,
  moonPlace,
  overhead,
  planetPlace,
  seenFrom,
  sunPlace,
  turned,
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
const agedOf = new Map(byAge.map(([star, name, years]) => [star, { name, years }]));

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
    const { name, years } = nameOf.get(thing.star) ?? agedOf.get(thing.star)!;
    const [chinese, tale] = tales[name] ?? [
      undefined,
      nameOf.has(thing.star)
        ? undefined
        : 'It has a number, but no name yet. You could give it one.',
    ];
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

export interface Birthday {
  star: number;
  /** The year its light set out. */
  year: number;
}
/** How high a place in the heavens ever stands over the ground. */
const highest = (at: Vector, { north }: Place) =>
  90 - Math.abs(north - (Math.asin(at[2]) * 180) / Math.PI);

/** The star whose light set out in the year someone was born, or as near to it as there is one,
 * among those that rise where they are. */
export function birthdayStar(
  born: number,
  date: Date,
  over: Place,
  stars: readonly { at: Vector; magnitude: number }[],
): Birthday | undefined {
  let best: (Birthday & { cost: number }) | undefined;
  for (const [star, name, years] of byAge) {
    const { at, magnitude } = stars[star]!;
    const top = highest(at, over);
    if (top < 12) continue;
    const year = Math.floor(yearsOf(date) - years);
    // The year counts most; then a name, a bright star and a high one.
    const cost =
      Math.abs(year - born) * 20 + magnitude - (tales[name] ? 2 : 0) + Math.max(0, 35 - top) / 12;
    if (!best || cost < best.cost) best = { star, year, cost };
  }
  return best && { star: best.star, year: best.year };
}

/** What is said of a birthday star, once it is known whose it is. */
export function birthdayLine({ year }: Birthday, born: number) {
  const after = year - born;
  if (!after)
    return `Its light set out in ${year}, the year you were born, and has been on its way to you ever since.`;
  const near =
    after === 1
      ? 'the year you turned one'
      : after === -1
        ? 'the year before you were born'
        : after > 0
          ? `the year you turned ${after}`
          : `${-after} years before you were born`;
  return `Its light set out in ${year}, ${near}. No star that the eye can see is nearer to your age.`;
}

const eight = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
];
export const wayOf = (bearing: number) =>
  eight[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]!;

/** How high something stands over a place at a time, in degrees. */
export const heightAt = (at: Vector, date: Date, over: Place) => heightOf(seenFrom(over, date, at));

const minute = 60_000;
/** How long the heavens take to turn once, in minutes. */
export const starDay = 1436;

/**
 * The minutes from now to when something is best seen: high enough and, if it can be, in the dark.
 * None if it never comes up.
 */
export function bestSeen(at: Vector, date: Date, over: Place) {
  let best: { wait: number; dark: boolean; height: number } | undefined;
  const enough = Math.min(38, highest(at, over) - 2);
  for (let wait = 0; wait < starDay; wait += 4) {
    const then = new Date(date.getTime() + wait * minute);
    const matrix = overhead(then, over);
    const height = heightOf(turned(matrix, at));
    if (height < 6) continue;
    const dark = heightOf(turned(matrix, sunPlace(then))) < -9;
    const better =
      !best ||
      (dark && !best.dark) ||
      (dark === best.dark && height > best.height && best.height < enough);
    if (better) best = { wait, dark, height };
  }
  return best;
}

const month = new Intl.DateTimeFormat('en', { month: 'long' });
/** The month in whose evenings something stands highest, at half past nine by the sun there. */
export function eveningsOf(at: Vector, date: Date, over: Place) {
  const halfPastNine = (21.5 - over.east / 15) * 60 * minute;
  const evenings = Array.from({ length: 12 }, (_, i) => {
    const day = Date.UTC(date.getFullYear(), date.getMonth() + i, 15);
    const evening = new Date(day + halfPastNine);
    return { evening, height: heightAt(at, evening, over) };
  });
  return month.format(evenings.reduce((a, b) => (b.height > a.height ? b : a)).evening);
}

/** Where to look for something out of doors, in words. */
export function whereToLook(at: Vector, date: Date, over: Place) {
  const ground = seenFrom(over, date, at);
  const height = heightOf(ground);
  const way = wayOf(bearingOf(ground));
  if (height > 75) return 'almost straight overhead';
  if (height > 52) return `high in the ${way}`;
  if (height > 26) return `half way up in the ${way}`;
  return `low in the ${way}`;
}
