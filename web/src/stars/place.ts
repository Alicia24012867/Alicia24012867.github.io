import type { Place } from './heavens.ts';
import { regions } from './places.ts';

/**
 * Whereabouts the visitor is: the city that names their time zone, which their clock knows. Nobody
 * is asked, and nothing leaves the browser.
 */
export function whereabouts(
  zone: string | undefined = Intl.DateTimeFormat().resolvedOptions().timeZone,
  minutesBehind = new Date().getTimezoneOffset(),
): Place & { city?: string } {
  const [region = '', ...rest] = (zone ?? '').split('/');
  const city = rest.join('/');
  for (const entry of city ? (regions[region]?.split(',') ?? []) : []) {
    const [names = '', north, east] = entry.split(' ');
    // A city may go by an older name as well.
    const [name = '', ...older] = names.split('=');
    if (name === city || older.includes(city))
      return { north: Number(north), east: Number(east), city: tidy(name) };
  }
  return { north: 35, east: -minutesBehind / 4 };
}
const tidy = (name: string) => name.split('/').pop()!.replaceAll('_', ' ');
