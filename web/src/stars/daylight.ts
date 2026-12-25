import { lightAt } from '../sky/hours.ts';
import { heightOf, seenFrom, sunPlace, type Place } from './heavens.ts';

const sunOver = (date: Date, place: Place) => seenFrom(place, date, sunPlace(date));
/** How high the sun stands over a place, in degrees. */
export const sunHeight = (date: Date, place: Place) => heightOf(sunOver(date, place));

/** Heights of the sun, and the hours of stories (sky/hours.ts) with the light that it gives from
 * there: as it comes up in the east, and as it goes down in the west. */
const heights = [
  { height: -15, morning: 4.3, evening: 20.6 },
  { height: -6, morning: 5.4, evening: 19.1 },
  { height: 0, morning: 6.2, evening: 18 },
  { height: 12, morning: 8, evening: 15.8 },
];

/** The light that a place has at a time, from the sun that really is over it. */
export function lightOver(date: Date, place: Place) {
  const sun = sunOver(date, place);
  const height = Math.min(12, Math.max(-15, heightOf(sun)));
  const next = Math.max(
    1,
    heights.findIndex((step) => step.height >= height),
  );
  const [from, to] = [heights[next - 1]!, heights[next]!];
  const way = (height - from.height) / (to.height - from.height);
  const morning = lightAt(from.morning + (to.morning - from.morning) * way);
  const evening = lightAt(from.evening + (to.evening - from.evening) * way);
  // Around noon, and around midnight, the one goes over into the other.
  const east = Math.min(1, Math.max(0, 0.5 + sun[0] * 2));
  const mixed = (name: keyof typeof morning) =>
    evening[name] + (morning[name] - evening[name]) * east;
  return {
    dawn: mixed('dawn'),
    gold: mixed('gold'),
    dusk: mixed('dusk'),
    night: mixed('night'),
  };
}

/** The minutes until it is dark enough for the stars there, if it gets so within a day. */
export function untilDark(date: Date, place: Place) {
  for (let wait = 0; wait < 1440; wait += 2)
    if (sunHeight(new Date(date.getTime() + wait * 60_000), place) < -12) return wait;
  return undefined;
}
