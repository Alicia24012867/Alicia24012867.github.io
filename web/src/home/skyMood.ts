import { daysOfNote, fullMoon, moods, shootingStars } from '../config/moods.ts';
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

/** The mood for a local time, another each day, and another while the sky is `covered`. */
export function moodOf(date: Date, covered = false) {
  const period = skyPeriod(date);
  // Nights run past midnight, so a mood day begins at 6:00.
  const dawn = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - +(date.getHours() < 6),
  );
  // Calendar days counted in UTC stay whole numbers across daylight saving changes.
  const day = Date.UTC(dawn.getFullYear(), dawn.getMonth(), dawn.getDate()) / 86_400_000;
  const { label, ...both } = moods[period];
  const lines = covered ? both.covered : both.lines;
  return { period, label, line: lines[day % lines.length], ordinary: true };
}

let last: { day: string; line?: string } | undefined;
interface Mood {
  period: ReturnType<typeof skyPeriod>;
  label: string;
  line: string;
  /** Whether it is only the mood of any day. */
  ordinary?: boolean;
}
/** What the clock says beside a local time: what there is to say of the day or the moon, or else
 * the mood. */
export function skyMood(date: Date, covered = false): Mood {
  const { ordinary, ...mood } = moodOf(date, covered);
  // Looked up once a day, and not every minute.
  const today = date.toDateString();
  if (last?.day !== today) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    last = { day: today, line: lineOfDay(date, timeZone) };
  }
  if (last.line) return { ...mood, label: daysOfNote.label, line: last.line };
  // The one night on which most of a shower's shooting stars fall.
  const shower = mood.period === 'day' ? undefined : showerOf(date);
  if (shower?.strength === 1) {
    const { name } = showers[shower.shower]!;
    const line = shootingStars[covered ? 'covered' : 'line'].replace('…', name);
    return { ...mood, label: shootingStars.label, line };
  }
  // Full to the eye for the better part of a day either way.
  const full = mood.period !== 'day' && Math.abs(moonPhase(date) - 0.5) < 0.028;
  if (!full) return { ...mood, ordinary };
  return { ...mood, label: fullMoon.label, line: fullMoon[covered ? 'covered' : 'line'] };
}
