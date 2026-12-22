import { moods } from '../config/moods.ts';
import { skyPeriod } from '../sky/hours.ts';

/** The mood for a local time. Nights run past midnight, so a mood day begins at 6:00. */
export function skyMood(date: Date) {
  const period = skyPeriod(date);
  const dawn = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - +(date.getHours() < 6),
  );
  // Calendar days counted in UTC stay whole numbers across daylight saving changes.
  const day = Date.UTC(dawn.getFullYear(), dawn.getMonth(), dawn.getDate()) / 86_400_000;
  const { label, lines } = moods[period];
  return { period, label, line: lines[day % lines.length] };
}
