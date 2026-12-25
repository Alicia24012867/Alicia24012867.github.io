import type { Place } from './heavens.ts';

/** Somewhere to look up from. */
export interface Lookout extends Place {
  /** Its city, and the time zone that its clocks keep. The visitor's own place has neither. */
  city?: string;
  zone?: string;
}

/** Whose sky there is for those who have not said where they are. */
export const london: Lookout = { north: 51.5, east: -0.13, city: 'London', zone: 'Europe/London' };

/** What a place is called: its city, or where it lies on the globe, with no line broken in it. */
export function placeName({ city, north, east }: Lookout) {
  const [up, along] = [north < 0 ? 'S' : 'N', east < 0 ? 'W' : 'E'];
  return city ?? [`${Math.abs(north)}°`, up, `${Math.abs(east)}°`, along].join('\u00a0');
}

/**
 * The visitor's own place, once they have let their browser tell it. It is taken to the nearest
 * degree, which the stars do not notice and which gives no town away, and stays in this browser.
 */
const key = 'alicia-sky-place';

export function readPlace(kept: string | null): Lookout | undefined {
  const [north = NaN, east = NaN] = (kept ?? '').split(' ').map(Number);
  return Math.abs(north) <= 90 && Math.abs(east) <= 180 ? { north, east } : undefined;
}
export function keptPlace() {
  try {
    return readPlace(localStorage.getItem(key));
  } catch {
    return undefined;
  }
}
/** Keeps it for the next visit, or forgets it. */
export function keepPlace(place?: Lookout) {
  try {
    if (place) localStorage.setItem(key, `${place.north} ${place.east}`);
    else localStorage.removeItem(key);
  } catch {
    // Then it is for this visit only.
  }
}

/** Asks the browser where the visitor is, and the browser asks them. */
export const findPlace = () =>
  new Promise<Lookout>((found, lost) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        found({ north: Math.round(coords.latitude), east: Math.round(coords.longitude) }),
      lost,
      { maximumAge: 3_600_000, timeout: 20_000 },
    ),
  );
/** Where a visitor is by now who has said so before, if the browser need not ask them again. */
export async function newestPlace() {
  const { state } = await navigator.permissions.query({ name: 'geolocation' });
  return state === 'granted' ? findPlace() : undefined;
}
