import type { Weather } from '../config/weather';

/** Levels at the start of a spell. Measure elapsed time, even when the page is asleep. */
export interface Traces {
  at: number;
  glass: number;
  water: number;
  snow: number;
  pools: number;
}

export function dry(at: number): Traces {
  return { at, glass: 0, water: 0, snow: 0, pools: 0 };
}

export function tracesAt(
  start: Traces,
  { rain = 0, snow = 0, fog = 0 }: Partial<Weather>,
  at: number,
): Traces {
  const seconds = Math.max(0, at - start.at) / 1000;
  // Seconds to completely cover or clear a surface. Even a fine mist clouds the glass.
  const settle = (from: number, to: number, collect: number, fade: number) =>
    from < to ? Math.min(to, from + seconds / collect) : Math.max(to, from - seconds / fade);
  return {
    at,
    glass: settle(start.glass, Math.max(fog, rain * 0.66, snow * 0.54), 3, 48),
    water: settle(start.water, rain, 12, 85),
    snow: settle(start.snow, snow, 38, rain ? 32 : 160),
    pools: settle(start.pools, rain >= 0.75 ? rain : 0, 26, 115),
  };
}

/** A tab may reopen long after a spell ended. Let the traces dry out in the meantime. */
export function restoreTraces(
  saved: unknown,
  weather: Weather,
  until: number,
  now: number,
): Traces {
  if (!saved || typeof saved !== 'object') return dry(now);
  const start = saved as Traces;
  if (
    !Number.isFinite(start.at) ||
    start.at > now ||
    start.at > until ||
    ![start.glass, start.water, start.snow, start.pools].every(
      (level) => Number.isFinite(level) && level >= 0 && level <= 1,
    )
  )
    return dry(now);
  const last = tracesAt(start, weather, Math.min(until, now));
  return tracesAt(last, {}, now);
}
