import { daysOfNote, fullMoon, shootingStars } from '../config/days.ts';
import { showers } from '../config/showers.ts';
import { moonPhase, skyPeriod, sunAngle } from '../sky/hours.ts';
import { isSouth } from '../sky/seasons.ts';
import { showerOf } from '../sky/showers.ts';

/** The line of a day that has one of its own, by the local calendar. */
export function lineOfDay(date: Date, timeZone?: string) {
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  const known = Object.entries(daysOfNote.lines).find(([, days]) =>
    days
      .split(' ')
      .some((each) => `${year}-${month + 1}-${day}` === each || `${month + 1}-${day}` === each),
  );
  if (known) return known[0];
  // Whether the sun comes to one of the four quarters of its year before the day is over.
  const quarter = (at: Date) => Math.floor(sunAngle(at) / 90);
  const turned = quarter(new Date(year, month, day + 1));
  if (turned === quarter(new Date(year, month, day))) return undefined;
  if (turned % 2 === 0) return daysOfNote.sun.even;
  return daysOfNote.sun[(turned === 1) !== isSouth(timeZone) ? 'longest' : 'shortest'];
}

let last: { day: string; line?: string } | undefined;

/** What there is to say of a day, or of its evening sky unless that is `covered`: on most days,
 * nothing. */
export function wordOfDay(date: Date, covered = false) {
  // Looked up once a day, and not every minute.
  const today = date.toDateString();
  if (last?.day !== today) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    last = { day: today, line: lineOfDay(date, timeZone) };
  }
  if (last.line || covered || skyPeriod(date) === 'day') return last.line;
  // The one night on which most of a shower's shooting stars fall.
  const shower = showerOf(date);
  if (shower?.strength === 1) return shootingStars.replace('…', showers[shower.shower]!.name);
  // Full to the eye for the better part of a day either way.
  return Math.abs(moonPhase(date) - 0.5) < 0.028 ? fullMoon : undefined;
}
