import type { Weather } from '../config/weather';

/** How deep snow lies on the umbrella, from 0 to 1, and when that was. */
export interface Snow {
  at: number;
  depth: number;
}
export const bare = (at: number): Snow => ({ at, depth: 0 });

/** How deep it lies later in a spell. The time counts even when the page is asleep. */
export function snowAt(start: Snow, { rain = 0, snow = 0 }: Partial<Weather>, at: number): Snow {
  const seconds = Math.max(0, at - start.at) / 1000;
  const depth =
    start.depth < snow
      ? Math.min(snow, start.depth + seconds / 38)
      : Math.max(snow, start.depth - seconds / (rain ? 32 : 160));
  return { at, depth };
}

/** A tab may reopen long after a spell ended: the snow has been melting in the meantime. */
export function restoreSnow(saved: unknown, weather: Weather, until: number, now: number): Snow {
  if (!saved || typeof saved !== 'object') return bare(now);
  const { at, depth } = saved as Snow;
  if (!Number.isFinite(at) || at > now || at > until || !(depth >= 0 && depth <= 1))
    return bare(now);
  const last = snowAt({ at, depth }, weather, Math.min(until, now));
  return snowAt(last, {}, now);
}
